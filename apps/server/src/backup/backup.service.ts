import type { DatabaseMaintenanceConfig } from '../app-config.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import {
  type AgeClientInterface,
  type Backup,
  type BackupFolderClientInterface,
  type BackupServiceInterface,
  listExpiredBackups,
  type PostgresDumpClientInterface,
} from './backup.domain';

interface BackupServiceInput {
  config: DatabaseMaintenanceConfig;
  postgresDumpClient: PostgresDumpClientInterface;
  ageClient: AgeClientInterface;
  backupFolderClient: BackupFolderClientInterface;
  clockClient: ClockClientInterface;
}

export class BackupService implements BackupServiceInterface {
  private readonly folder: string;
  private readonly publicKey: string;
  private readonly postgresDumpClient: PostgresDumpClientInterface;
  private readonly ageClient: AgeClientInterface;
  private readonly backupFolderClient: BackupFolderClientInterface;
  private readonly clockClient: ClockClientInterface;

  constructor(input: BackupServiceInput) {
    this.folder = input.config.backup.directory;
    this.publicKey = input.config.backup.publicKey;
    this.postgresDumpClient = input.postgresDumpClient;
    this.ageClient = input.ageClient;
    this.backupFolderClient = input.backupFolderClient;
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
      const dumpPath = this.backupFolderClient.joinPath(privateFolder, 'database.dump');
      await this.writeCheckedDump(dumpPath);

      return await this.writeEncryptedBackup(dumpPath, createdAt);
    } finally {
      await this.backupFolderClient.deleteFolder(privateFolder);
    }
  }

  private async writeCheckedDump(dumpPath: string): Promise<void> {
    this.postgresDumpClient.writeDump(dumpPath);
    await this.backupFolderClient.checkNotEmpty(dumpPath);
    this.postgresDumpClient.checkDump(dumpPath);
  }

  private async writeEncryptedBackup(dumpPath: string, createdAt: Date): Promise<string> {
    const backupName = this.backupFolderClient.createBackupName(createdAt);
    const backupPath = this.backupFolderClient.joinPath(this.folder, backupName);
    const partialPath = `${backupPath}.partial`;

    await this.encryptAndMoveBackup(dumpPath, partialPath, backupPath);
    return backupName;
  }

  private async encryptAndMoveBackup(
    dumpPath: string,
    partialPath: string,
    backupPath: string
  ): Promise<void> {
    try {
      this.ageClient.encrypt({
        publicKey: this.publicKey,
        inputPath: dumpPath,
        outputPath: partialPath,
      });
      await this.backupFolderClient.checkNotEmpty(partialPath);

      await this.backupFolderClient.moveFile(partialPath, backupPath);
    } finally {
      await this.backupFolderClient.deleteFileIfPresent(partialPath);
    }
  }
}
