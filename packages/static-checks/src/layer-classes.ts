import type { Linter } from 'eslint';

import type { LayerSuffixes } from './layer-classes.domain';

const requiredClassSuffixesByFileSuffix = {
  service: 'Service',
  controller: 'Controller',
  repository: 'Repository',
  router: 'Router',
  client: 'Client',
  middleware: 'Middleware',
};

const fileAndClassSuffixPairs = Object.entries(requiredClassSuffixesByFileSuffix);

export const layerClassConfigs: Linter.Config[] = fileAndClassSuffixPairs.map(
  ([fileSuffix, classSuffix]) => toLayerClassConfig({ fileSuffix, classSuffix })
);

function toLayerClassConfig({ fileSuffix, classSuffix }: LayerSuffixes): Linter.Config {
  const classSuffixConvention = { selector: 'class', format: null, suffix: [classSuffix] };

  return {
    files: [`apps/server/src/**/*.${fileSuffix}.ts`],
    rules: {
      'max-classes-per-file': ['error', 1],
      'local/require-layer-class': 'error',
      '@typescript-eslint/naming-convention': ['error', classSuffixConvention],
    },
  };
}
