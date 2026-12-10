import type { RestoreConfig } from '../app-config.domain';
import {
  type AgeClientInterface,
  type BackupFolderClientInterface,
  isBackupName,
  type PostgresDumpClientInterface,
  type Restore,
} from './backup.domain';

interface RestoreServiceInput {
  config: RestoreConfig;
  postgresDumpClient: PostgresDumpClientInterface;
  ageClient: AgeClientInterface;
  backupFolderClient: BackupFolderClientInterface;
}

export class RestoreService {
  private readonly folder: string;
  private readonly postgresDumpClient: PostgresDumpClientInterface;
  private readonly ageClient: AgeClientInterface;
  private readonly backupFolderClient: BackupFolderClientInterface;

  constructor(input: RestoreServiceInput) {
    this.folder = input.config.backup.directory;
    this.postgresDumpClient = input.postgresDumpClient;
    this.ageClient = input.ageClient;
    this.backupFolderClient = input.backupFolderClient;
  }

  async restoreBackup({ backupName, privateKey }: Restore): Promise<void> {
    if (!isBackupName(backupName)) {
      throw new Error('Enter the name of a Run My Day backup.');
    }

    const privateFolder = await this.backupFolderClient.createPrivateFolder('run-my-day-restore-');

    try {
      const dumpPath = this.backupFolderClient.joinPath(privateFolder, 'database.dump');
      const scriptPath = this.backupFolderClient.joinPath(privateFolder, 'database.sql');
      const encryptedPath = this.backupFolderClient.joinPath(this.folder, backupName);
      this.ageClient.decrypt({ privateKey, encryptedPath, outputPath: dumpPath });
      this.postgresDumpClient.writeRestoreScript(dumpPath, scriptPath);
      this.postgresDumpClient.replaceDatabase(scriptPath);
    } finally {
      await this.backupFolderClient.deleteFolder(privateFolder);
    }
  }
}
