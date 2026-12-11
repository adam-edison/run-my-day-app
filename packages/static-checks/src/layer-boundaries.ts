import { resolve } from 'node:path';

import type { Linter } from 'eslint';
import boundaries from 'eslint-plugin-boundaries';
import type { DependenciesPolicy, FileDescriptor, Settings } from 'eslint-plugin-boundaries';

import { serverFileSuffixes } from './layer-files';

const repositoryRoot = resolve(import.meta.dirname, '..', '..', '..');

const betterAuthFiles: FileDescriptor[] = [
  { pattern: 'apps/server/src/authentication/better-auth.client.ts', category: 'better-auth' },
  { pattern: 'apps/server/src/**/authentication.schema.ts', category: 'better-auth-table' },
];

const serverLayerFiles: FileDescriptor[] = serverFileSuffixes.map(toServerLayerFile);

const layerFiles: FileDescriptor[] = [
  { pattern: 'apps/server/src/app.config.ts', category: 'app-config' },
  { pattern: 'apps/server/src/app-config.domain.ts', category: 'app-config-types' },
  { pattern: 'apps/server/src/logging/logger.client.ts', category: 'logger-client' },
  ...betterAuthFiles,
  ...serverLayerFiles,
  { pattern: 'apps/server/tests/_repositories/**', category: 'test-repository' },
  { pattern: 'apps/server/tests/**', category: 'server-test' },
  { pattern: 'apps/server/src/**', category: 'server' },
  { pattern: 'apps/server/bin/**', category: 'program' },
  { pattern: 'apps/client/src/**/hooks/*.hook.ts', category: 'client-hook' },
  { pattern: 'packages/core/src/**', category: 'core' },
  { pattern: 'packages/core/tests/**', category: 'core-test' },
  { pattern: '**/*', category: 'source' },
];

const xstateModule = { module: { origin: 'external', source: 'xstate' } };
const xstateReactModule = { module: { origin: 'external', source: '@xstate/react' } };
const zodModule = { module: { origin: 'external', source: 'zod' } };
const varlockEnvModule = { module: { origin: 'external', source: 'varlock', internalPath: 'env' } };
const pinoModules = { module: { origin: 'external', source: ['pino', 'pino-pretty'] } };

const xstatePolicies: DependenciesPolicy[] = [
  { disallow: { to: xstateModule }, message: 'Only the core package imports XState.' },
  { from: { file: { categories: ['core', 'core-test'] } }, allow: { to: xstateModule } },
  {
    disallow: { to: xstateReactModule },
    message: 'Only client hooks import @xstate/react.',
  },
  { from: { file: { categories: 'client-hook' } }, allow: { to: xstateReactModule } },
];

const loggingPolicies: DependenciesPolicy[] = [
  {
    disallow: { to: pinoModules },
    message: 'Only logger.client.ts imports Pino. Log through LoggerClient.',
  },
  { from: { file: { categories: 'logger-client' } }, allow: { to: pinoModules } },
];

const servicePolicies: DependenciesPolicy[] = [
  {
    from: { file: { categories: 'service' } },
    disallow: { to: [{ module: { origin: '*' } }] },
    message:
      'A service imports only domain files, error files, and the core package. ' +
      'Reach an adapter through its port.',
  },
  {
    from: { file: { categories: 'service' } },
    allow: { to: { file: { categories: ['domain', 'error', 'core'] } } },
  },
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

const tablePolicies: DependenciesPolicy[] = [
  {
    from: { file: { categories: ['server', 'program'] } },
    disallow: { to: { file: { categories: 'schema' } } },
    message: 'Only a repository imports a table.',
  },
  {
    from: { file: { categories: ['repository', 'schema'] } },
    allow: { to: { file: { categories: 'schema' } } },
  },
  {
    from: { file: { categories: 'better-auth' } },
    allow: { to: { file: { categories: 'better-auth-table' } } },
  },
];

const testRepositoryPolicies: DependenciesPolicy[] = [
  {
    disallow: { to: { file: { categories: 'test-repository' } } },
    message: 'Application code never imports a test repository.',
  },
  {
    from: { file: { categories: ['test-repository', 'server-test'] } },
    allow: { to: { file: { categories: 'test-repository' } } },
  },
];

const programPolicies: DependenciesPolicy[] = [
  {
    from: { file: { categories: 'program' } },
    disallow: { to: { file: { categories: 'server' } } },
    message: 'A program imports only a container.',
  },
  {
    from: { file: { categories: 'program' } },
    allow: { to: { file: { categories: 'container' } } },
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

const settingsPolicies: DependenciesPolicy[] = [
  {
    disallow: { to: varlockEnvModule },
    message: 'Only app.config.ts reads the settings from Varlock.',
  },
  { from: { file: { categories: 'app-config' } }, allow: { to: varlockEnvModule } },
  {
    from: { file: { categories: 'app-config-types' } },
    allow: { to: varlockEnvModule, dependency: { kind: 'type', specifiers: 'TypedEnvSchema' } },
  },
  {
    from: { file: { categories: 'app-config' } },
    disallow: { to: zodModule },
    message: 'Varlock checks the settings. Build the config from ENV without a second schema.',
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
          policies: [
            ...servicePolicies,
            ...xstatePolicies,
            ...loggingPolicies,
            ...serverLayerPolicies,
            ...tablePolicies,
            ...testRepositoryPolicies,
            ...programPolicies,
            ...domainPolicies,
            ...settingsPolicies,
          ],
        },
      ],
    },
  },
];

function toServerLayerFile(layerName: string): FileDescriptor {
  return { pattern: `apps/server/src/**/*.${layerName}.ts`, category: layerName };
}
