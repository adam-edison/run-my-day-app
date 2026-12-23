import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { createEmptyFolder } from '../secret-scan-folders';

export async function writeSettingsFile(text: string): Promise<string> {
  const folder = await createEmptyFolder();
  const path = join(folder, 'harness.settings.json');
  await writeFile(path, text);
  return path;
}
