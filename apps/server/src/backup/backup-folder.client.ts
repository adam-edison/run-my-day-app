import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readdir, rename, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  type Backup,
  type BackupFolderClientInterface,
  listBackups,
  toBackupName,
} from './backup.domain';

export class BackupFolderClient implements BackupFolderClientInterface {
  createBackupName(createdAt: Date): string {
    const uniqueId = randomUUID();
    return toBackupName(createdAt, uniqueId);
  }

  joinPath(folder: string, name: string): string {
    return join(folder, name);
  }

  async createFolder(folder: string): Promise<void> {
    await mkdir(folder, { recursive: true });
  }

  async createPrivateFolder(namePrefix: string): Promise<string> {
    const systemFolder = tmpdir();
    const folderPrefix = join(systemFolder, namePrefix);
    return mkdtemp(folderPrefix);
  }

  async deleteFolder(folder: string): Promise<void> {
    await rm(folder, { recursive: true });
  }

  async listBackups(folder: string): Promise<Backup[]> {
    const fileNames = await readdir(folder);
    return listBackups(fileNames);
  }

  async deleteBackups(folder: string, backups: Backup[]): Promise<void> {
    const paths = backups.map(({ name }) => join(folder, name));
    const deletions = paths.map(path => rm(path));
    await Promise.all(deletions);
  }

  async checkNotEmpty(path: string): Promise<void> {
    const { size } = await stat(path);

    if (size === 0) {
      throw new Error('The backup file is empty');
    }
  }

  async moveFile(fromPath: string, toPath: string): Promise<void> {
    await rename(fromPath, toPath);
  }

  async deleteFileIfPresent(path: string): Promise<void> {
    await rm(path, { force: true });
  }
}
