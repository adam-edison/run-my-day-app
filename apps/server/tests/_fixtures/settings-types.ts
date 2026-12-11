import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createFolderWithFiles } from './temp-folder';

export const repositoryRoot = join(import.meta.dirname, '..', '..', '..', '..');
export const typesRelativePath = 'apps/server/settings.d.ts';

const schemaName = '.env.schema';

export function readGeneratedSettingsTypes(): string {
  const schemaPath = join(repositoryRoot, schemaName);
  const schema = readFileSync(schemaPath, 'utf8');

  const tempFolder = createFolderWithFiles({ [schemaName]: schema });
  const tempSchemaPath = join(tempFolder, schemaName);

  execFileSync('npx', ['varlock', 'codegen', '--path', tempSchemaPath], { cwd: repositoryRoot });

  const generatedTypesPath = join(tempFolder, typesRelativePath);
  return readFileSync(generatedTypesPath, 'utf8');
}
