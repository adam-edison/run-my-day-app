import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { commitAllFiles, runGit } from '../secret-scan-folders';

const PACKAGE_LOCK = JSON.stringify({
  packages: { 'node_modules/@playwright/test': { version: '1.65.2' } },
});

export async function createOriginalCopy(folder: string): Promise<void> {
  await mkdir(join(folder, '.harness'), { recursive: true });
  await writeFile(join(folder, 'README.md'), 'Run My Day\n');
  await writeFile(join(folder, 'package-lock.json'), PACKAGE_LOCK);
  await writeFile(join(folder, 'deleted.txt'), 'Deleted text\n');
  await mkdir(join(folder, 'docker/database/init'), { recursive: true });
  await writeFile(join(folder, 'docker/database/init/01-create-roles.sql'), 'SELECT 1;\n');
  await mkdir(join(folder, 'docker/garage'));
  await writeFile(join(folder, 'docker/garage/garage.toml'), 'db_engine = "sqlite"\n');
  runGit(folder, ['init', '--quiet', '--initial-branch=main']);
  runGit(folder, ['remote', 'add', 'origin', folder]);
  commitAllFiles(folder);
}
