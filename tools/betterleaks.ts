import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const VERSION = '1.10.1';
const TOOL_FOLDER = resolve(import.meta.dirname, `../node_modules/.cache/betterleaks-${VERSION}`);
const PROGRAM_PATH = resolve(TOOL_FOLDER, 'betterleaks');
const DOWNLOAD_URL = `https://github.com/betterleaks/betterleaks/releases/download/v${VERSION}`;

const CHECKSUMS: Record<string, string> = {
  darwin_arm64: 'ca91eb3b006f15478411f235b5e2712fb15cea74f6701ebadc2364efe0af1403',
  darwin_x64: '1ae2e3885d161918d8ad2e911e205e73f0d9ffba52c85b38126586c52d355ef4',
  linux_arm64: '62a63199f9f61a6b5e5a6f58f048493db20fbc8c770014f4d903a4d97886e1bf',
  linux_x64: 'c174b42d7aa60caf58c0c3e555c0e4bed01fe6b0d99a412bce777b5af4ce913e',
};

export async function installBetterleaks(): Promise<void> {
  if (existsSync(PROGRAM_PATH)) {
    return;
  }

  const platform = `${process.platform}_${process.arch}`;
  const archive = await fetchArchive(platform);
  validateChecksum(platform, archive);
  await installArchive(archive);
}

export function runBetterleaks(commandArgs: string[]): SpawnSyncReturns<string> {
  return spawnSync(PROGRAM_PATH, commandArgs, { encoding: 'utf8' });
}

async function fetchArchive(platform: string): Promise<Buffer> {
  const archiveUrl = `${DOWNLOAD_URL}/betterleaks_${VERSION}_${platform}.tar.gz`;
  const response = await fetch(archiveUrl);

  if (!response.ok) {
    throw new Error(`The download of Betterleaks failed with status ${response.status}`);
  }

  const archiveBytes = await response.arrayBuffer();
  return Buffer.from(archiveBytes);
}

function validateChecksum(platform: string, archive: Buffer): void {
  const checksum = createHash('sha256').update(archive).digest('hex');

  if (checksum !== CHECKSUMS[platform]) {
    throw new Error(`The Betterleaks download for ${platform} has the wrong checksum`);
  }
}

async function installArchive(archive: Buffer): Promise<void> {
  const newFolder = `${TOOL_FOLDER}-${process.pid}`;
  const archivePath = resolve(newFolder, 'betterleaks.tar.gz');
  await mkdir(newFolder, { recursive: true });
  await writeFile(archivePath, archive);
  const unpackArgs = ['-xzf', archivePath, '-C', newFolder, 'betterleaks'];
  const { status, stderr } = spawnSync('tar', unpackArgs, { encoding: 'utf8' });

  if (status !== 0) {
    throw new Error(`Betterleaks could not be unpacked: ${stderr}`);
  }

  await rm(TOOL_FOLDER, { recursive: true, force: true });
  await rename(newFolder, TOOL_FOLDER);
}
