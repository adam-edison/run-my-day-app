import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { onTestFinished } from 'vitest';

interface TempFile {
  tempFolder: string;
  relativePath: string;
  content: string;
}

export function createFolderWithFiles(contentByRelativePath: Record<string, string>): string {
  const tempFolder = createTempFolder();
  const files = Object.entries(contentByRelativePath);

  for (const [relativePath, content] of files) {
    writeTempFile({ tempFolder, relativePath, content });
  }

  return tempFolder;
}

function createTempFolder(): string {
  const systemTempFolder = tmpdir();
  const tempFolderPrefix = join(systemTempFolder, 'run-my-day-test-');
  const tempFolder = mkdtempSync(tempFolderPrefix);
  onTestFinished(() => rmSync(tempFolder, { recursive: true, force: true }));
  return tempFolder;
}

function writeTempFile({ tempFolder, relativePath, content }: TempFile): void {
  const filePath = join(tempFolder, relativePath);
  const parentFolder = dirname(filePath);
  mkdirSync(parentFolder, { recursive: true });
  writeFileSync(filePath, content);
}
