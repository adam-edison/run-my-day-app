import type { Linter } from 'eslint';

import { functionNameConvention } from './function-names';

const requiredClassSuffixesByFileSuffix = {
  service: 'Service',
  controller: 'Controller',
  repository: 'Repository',
  router: 'Router',
  client: 'Client',
};

const fileAndClassSuffixPairs = Object.entries(requiredClassSuffixesByFileSuffix);

const requiredClassLayerConfigs = fileAndClassSuffixPairs.map(([fileSuffix, classSuffix]) =>
  toRequiredClassLayerConfig({ fileSuffix, classSuffix })
);

const middlewareConfig = toLayerClassConfig({
  fileSuffix: 'middleware',
  classSuffix: 'Middleware',
});

export const layerClassConfigs: Linter.Config[] = [...requiredClassLayerConfigs, middlewareConfig];

interface LayerSuffixes {
  fileSuffix: string;
  classSuffix: string;
}

function toRequiredClassLayerConfig(suffixes: LayerSuffixes): Linter.Config {
  const layerClassConfig = toLayerClassConfig(suffixes);
  const rules: Linter.RulesRecord = {
    ...layerClassConfig.rules,
    'local/require-layer-class': 'error',
  };
  return { ...layerClassConfig, rules };
}

function toLayerClassConfig({ fileSuffix, classSuffix }: LayerSuffixes): Linter.Config {
  const classSuffixConvention = { selector: 'class', format: null, suffix: [classSuffix] };

  return {
    files: [`apps/server/src/**/*.${fileSuffix}.ts`],
    rules: {
      'max-classes-per-file': ['error', 1],
      '@typescript-eslint/naming-convention': [
        'error',
        ...functionNameConvention,
        classSuffixConvention,
      ],
    },
  };
}
