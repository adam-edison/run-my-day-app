import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { createEmptyFolder } from '../secret-scan-folders';

export async function writeBodyFile(text: string): Promise<string> {
  const folder = await createEmptyFolder();
  const path = join(folder, 'body.md');
  await writeFile(path, text);
  return path;
}
