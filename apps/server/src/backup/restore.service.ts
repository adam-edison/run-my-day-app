import { toImageType } from '@run-my-day/core/task-image';

import type { RestoreConfig } from '../app-config.domain';
import type { ImageStorageClientInterface } from '../image-storage/image-storage.domain';
import {
  type AgeClientInterface,
  type ArchiveClientInterface,
  type BackupFolderClientInterface,
  DUMP_FILE_NAME,
  IMAGES_FOLDER_NAME,
  isArchiveBackupName,
  isBackupName,
  type PostgresRestoreClientInterface,
  type Restore,
} from './backup.domain';

interface RestoreServiceInput {
  config: RestoreConfig;
  postgresRestoreClient: PostgresRestoreClientInterface;
  ageClient: AgeClientInterface;
  archiveClient: ArchiveClientInterface;
  backupFolderClient: BackupFolderClientInterface;
  imageStorageClient: ImageStorageClientInterface;
}

export class RestoreService {
  private readonly folder: string;
  private readonly postgresRestoreClient: PostgresRestoreClientInterface;
  private readonly ageClient: AgeClientInterface;
  private readonly archiveClient: ArchiveClientInterface;
  private readonly backupFolderClient: BackupFolderClientInterface;
  private readonly imageStorageClient: ImageStorageClientInterface;

  constructor(input: RestoreServiceInput) {
    this.folder = input.config.backup.directory;
    this.postgresRestoreClient = input.postgresRestoreClient;
    this.ageClient = input.ageClient;
    this.archiveClient = input.archiveClient;
    this.backupFolderClient = input.backupFolderClient;
    this.imageStorageClient = input.imageStorageClient;
  }

  async restoreBackup({ backupName, privateKey }: Restore): Promise<void> {
    if (!isBackupName(backupName)) {
      throw new Error('Enter the name of a Run My Day backup.');
    }

    const privateFolder = await this.backupFolderClient.createPrivateFolder('run-my-day-restore-');

    await this.restoreAndCleanUp({ backupName, privateKey }, privateFolder);
  }

  private async restoreAndCleanUp(
    { backupName, privateKey }: Restore,
    privateFolder: string
  ): Promise<void> {
    try {
      const dumpPath = this.backupFolderClient.joinPath(privateFolder, DUMP_FILE_NAME);
      const scriptPath = this.backupFolderClient.joinPath(privateFolder, 'database.sql');
      const encryptedPath = this.backupFolderClient.joinPath(this.folder, backupName);
      const hasImages = isArchiveBackupName(backupName);
      const archivePath = this.backupFolderClient.joinPath(privateFolder, 'backup.tar');
      const decryptedPath = hasImages ? archivePath : dumpPath;

      this.ageClient.decrypt({ privateKey, encryptedPath, outputPath: decryptedPath });

      if (hasImages) {
        this.archiveClient.extractArchive({ archivePath, folder: privateFolder });
      }

      this.postgresRestoreClient.writeRestoreScript(dumpPath, scriptPath);
      this.postgresRestoreClient.replaceDatabase(scriptPath);

      if (hasImages) {
        await this.replaceImages(privateFolder);
      }
    } finally {
      await this.backupFolderClient.deleteFolder(privateFolder);
    }
  }

  private async replaceImages(privateFolder: string): Promise<void> {
    const imagesFolder = this.backupFolderClient.joinPath(privateFolder, IMAGES_FOLDER_NAME);
    const backupKeys = await this.backupFolderClient.listFiles(imagesFolder);

    for (const key of backupKeys) {
      const imagePath = this.backupFolderClient.joinPath(imagesFolder, key);
      const bytes = await this.backupFolderClient.readFile(imagePath);
      const contentType = toImageType(bytes);
      await this.imageStorageClient.putImage({ key, bytes, contentType });
    }

    const currentImages = await this.imageStorageClient.listImageKeys();
    const keptKeys = new Set(backupKeys);
    const extraKeys = currentImages.map(({ key }) => key).filter(key => !keptKeys.has(key));
    await this.imageStorageClient.deleteImages(extraKeys);
  }
}
