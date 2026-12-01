import { resolve } from 'node:path';

import type { Linter } from 'eslint';
import boundaries from 'eslint-plugin-boundaries';
import type { DependenciesPolicy, FileDescriptor, Settings } from 'eslint-plugin-boundaries';

const repositoryRoot = resolve(import.meta.dirname, '..', '..', '..');

const serverLayerNames = ['controller', 'service', 'domain', 'repository', 'middleware'];

const serverLayerFiles: FileDescriptor[] = serverLayerNames.map(toServerLayerFile);

const layerFiles: FileDescriptor[] = [
  ...serverLayerFiles,
  { pattern: 'apps/server/src/**', category: 'server' },
  { pattern: 'packages/core/src/**', category: 'core' },
  { pattern: '**/*', category: 'source' },
];

const xstateModule = { module: { origin: 'external', source: 'xstate' } };
const zodModule = { module: { origin: 'external', source: 'zod' } };

const xstatePolicies: DependenciesPolicy[] = [
  { disallow: { to: xstateModule }, message: 'Only the core package imports XState.' },
  { from: { file: { categories: 'core' } }, allow: { to: xstateModule } },
];

const serverLayerPolicies: DependenciesPolicy[] = [
  {
    from: { file: { categories: ['controller', 'middleware', 'repository'] } },
    disallow: { to: { file: { categories: 'repository' } } },
    message: 'Import the repository port from the domain file.',
  },
  {
    from: { file: { categories: ['service', 'middleware', 'repository'] } },
    disallow: { to: { file: { categories: 'controller' } } },
    message: 'Only the container imports a controller.',
  },
  {
    from: { file: { categories: 'repository' } },
    disallow: { to: { file: { categories: 'service' } } },
    message: 'A repository does not call a service.',
  },
  {
    from: { file: { categories: ['controller', 'middleware'] } },
    disallow: { to: zodModule },
    message: 'Parse the request in the request file of the feature.',
  },
];

const domainPolicies: DependenciesPolicy[] = [
  {
    from: { file: { categories: 'domain' } },
    disallow: { to: { file: { categories: 'server' } } },
    message: 'A domain file imports only other domain files.',
  },
  {
    from: { file: { categories: 'domain' } },
    allow: { to: { file: { categories: 'domain' } } },
  },
];

const layerSettings: Settings = {
  'boundaries/root-path': repositoryRoot,
  'boundaries/files': layerFiles,
};

export const layerBoundaryConfigs: Linter.Config[] = [
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      ...layerSettings,
      'import/resolver': { typescript: { alwaysTryTypes: true } },
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'allow',
          checkAllOrigins: true,
          policies: [...xstatePolicies, ...serverLayerPolicies, ...domainPolicies],
        },
      ],
    },
  },
];

function toServerLayerFile(layerName: string): FileDescriptor {
  return { pattern: `apps/server/src/**/*.${layerName}.ts`, category: layerName };
}
