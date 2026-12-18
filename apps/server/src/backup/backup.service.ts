import type { DatabaseMaintenanceConfig } from '../app-config.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { ImageStorageClientInterface } from '../image-storage/image-storage.domain';
import {
  type AgeClientInterface,
  type ArchiveClientInterface,
  type Backup,
  type BackupFolderClientInterface,
  type BackupServiceInterface,
  DUMP_FILE_NAME,
  IMAGES_FOLDER_NAME,
  listExpiredBackups,
  type PostgresDumpClientInterface,
} from './backup.domain';

const ARCHIVE_FILE_NAME = 'backup.tar';

interface BackupServiceInput {
  config: DatabaseMaintenanceConfig;
  postgresDumpClient: PostgresDumpClientInterface;
  ageClient: AgeClientInterface;
  archiveClient: ArchiveClientInterface;
  backupFolderClient: BackupFolderClientInterface;
  imageStorageClient: ImageStorageClientInterface;
  clockClient: ClockClientInterface;
}

export class BackupService implements BackupServiceInterface {
  private readonly folder: string;
  private readonly publicKey: string;
  private readonly postgresDumpClient: PostgresDumpClientInterface;
  private readonly ageClient: AgeClientInterface;
  private readonly archiveClient: ArchiveClientInterface;
  private readonly backupFolderClient: BackupFolderClientInterface;
  private readonly imageStorageClient: ImageStorageClientInterface;
  private readonly clockClient: ClockClientInterface;

  constructor(input: BackupServiceInput) {
    this.folder = input.config.backup.directory;
    this.publicKey = input.config.backup.publicKey;
    this.postgresDumpClient = input.postgresDumpClient;
    this.ageClient = input.ageClient;
    this.archiveClient = input.archiveClient;
    this.backupFolderClient = input.backupFolderClient;
    this.imageStorageClient = input.imageStorageClient;
    this.clockClient = input.clockClient;
  }

  async createCheckedBackup(): Promise<Backup> {
    const createdAt = this.clockClient.now();
    const name = await this.createBackup(createdAt);
    return { name, createdAt };
  }

  async deleteExpiredBackups(): Promise<void> {
    const backups = await this.backupFolderClient.listBackups(this.folder);
    const expiredBackups = listExpiredBackups(backups);
    await this.backupFolderClient.deleteBackups(this.folder, expiredBackups);
  }

  private async createBackup(createdAt: Date): Promise<string> {
    await this.backupFolderClient.createFolder(this.folder);
    const privateFolder = await this.backupFolderClient.createPrivateFolder('run-my-day-backup-');
    return await this.createBackupInFolder(privateFolder, createdAt);
  }

  private async createBackupInFolder(privateFolder: string, createdAt: Date): Promise<string> {
    try {
      const dumpPath = this.backupFolderClient.joinPath(privateFolder, DUMP_FILE_NAME);
      await this.writeCheckedDump(dumpPath);
      await this.writeImages(privateFolder);

      const archivePath = this.backupFolderClient.joinPath(privateFolder, ARCHIVE_FILE_NAME);
      const names = [DUMP_FILE_NAME, IMAGES_FOLDER_NAME];
      this.archiveClient.createArchive({ folder: privateFolder, names, archivePath });
      return await this.writeEncryptedBackup(archivePath, createdAt);
    } finally {
      await this.backupFolderClient.deleteFolder(privateFolder);
    }
  }

  private async writeCheckedDump(dumpPath: string): Promise<void> {
    this.postgresDumpClient.writeDump(dumpPath);
    await this.backupFolderClient.checkNotEmpty(dumpPath);
    this.postgresDumpClient.checkDump(dumpPath);
  }

  private async writeImages(privateFolder: string): Promise<void> {
    const imagesFolder = this.backupFolderClient.joinPath(privateFolder, IMAGES_FOLDER_NAME);
    await this.backupFolderClient.createFolder(imagesFolder);
    const imageKeys = await this.imageStorageClient.listImageKeys();

    for (const { key } of imageKeys) {
      const bytes = await this.imageStorageClient.readImage(key);
      const imagePath = this.backupFolderClient.joinPath(imagesFolder, key);
      await this.backupFolderClient.writeFile(imagePath, bytes);
    }
  }

  private async writeEncryptedBackup(archivePath: string, createdAt: Date): Promise<string> {
    const backupName = this.backupFolderClient.createBackupName(createdAt);
    const backupPath = this.backupFolderClient.joinPath(this.folder, backupName);
    const partialPath = `${backupPath}.partial`;

    await this.encryptAndMoveBackup(archivePath, partialPath, backupPath);
    return backupName;
  }

  private async encryptAndMoveBackup(
    archivePath: string,
    partialPath: string,
    backupPath: string
  ): Promise<void> {
    try {
      this.ageClient.encrypt({
        publicKey: this.publicKey,
        inputPath: archivePath,
        outputPath: partialPath,
      });
      await this.backupFolderClient.checkNotEmpty(partialPath);

      await this.backupFolderClient.moveFile(partialPath, backupPath);
    } finally {
      await this.backupFolderClient.deleteFileIfPresent(partialPath);
    }
  }
}
