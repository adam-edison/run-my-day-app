import { join } from 'node:path';

import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

import { layerBoundaryConfigs } from '../../src/layer-boundaries';

const fixtureRoot = join(import.meta.dirname, 'layer-boundaries');

const linter = new Linter({ cwd: fixtureRoot });

const configs: Linter.Config[] = [
  { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
  ...layerBoundaryConfigs,
  { settings: { 'boundaries/root-path': fixtureRoot } },
];

export function listLayerBoundaryMessages(code: string, filePath: string): string[] {
  const absoluteFilePath = join(fixtureRoot, filePath);
  const messages = linter.verify(code, configs, absoluteFilePath);
  return messages.map(message => message.message);
}
