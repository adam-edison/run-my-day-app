import type { RestoreConfig } from '../app-config.domain';
import {
  type AgeClientInterface,
  type BackupFolderClientInterface,
  isBackupName,
  type PostgresRestoreClientInterface,
  type Restore,
} from './backup.domain';

interface RestoreServiceInput {
  config: RestoreConfig;
  postgresRestoreClient: PostgresRestoreClientInterface;
  ageClient: AgeClientInterface;
  backupFolderClient: BackupFolderClientInterface;
}

export class RestoreService {
  private readonly folder: string;
  private readonly postgresRestoreClient: PostgresRestoreClientInterface;
  private readonly ageClient: AgeClientInterface;
  private readonly backupFolderClient: BackupFolderClientInterface;

  constructor(input: RestoreServiceInput) {
    this.folder = input.config.backup.directory;
    this.postgresRestoreClient = input.postgresRestoreClient;
    this.ageClient = input.ageClient;
    this.backupFolderClient = input.backupFolderClient;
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
      const dumpPath = this.backupFolderClient.joinPath(privateFolder, 'database.dump');
      const scriptPath = this.backupFolderClient.joinPath(privateFolder, 'database.sql');
      const encryptedPath = this.backupFolderClient.joinPath(this.folder, backupName);

      this.ageClient.decrypt({ privateKey, encryptedPath, outputPath: dumpPath });
      this.postgresRestoreClient.writeRestoreScript(dumpPath, scriptPath);

      this.postgresRestoreClient.replaceDatabase(scriptPath);
    } finally {
      await this.backupFolderClient.deleteFolder(privateFolder);
    }
  }
}
