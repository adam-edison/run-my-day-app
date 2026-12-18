import { randomUUID } from 'node:crypto';
import type { Dirent } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';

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

  async writeFile(path: string, bytes: Uint8Array): Promise<void> {
    const folder = dirname(path);
    await mkdir(folder, { recursive: true });
    await writeFile(path, bytes);
  }

  async readFile(path: string): Promise<Uint8Array> {
    const buffer = await readFile(path);
    return new Uint8Array(buffer);
  }

  async listFiles(folder: string): Promise<string[]> {
    const entries = await readdir(folder, { recursive: true, withFileTypes: true });
    const files = entries.filter(entry => entry.isFile());
    return files.map(entry => toRelativeKey(folder, entry));
  }
}

function toRelativeKey(folder: string, entry: Dirent): string {
  const path = join(entry.parentPath, entry.name);
  const relativePath = relative(folder, path);
  return relativePath.split(sep).join('/');
}
