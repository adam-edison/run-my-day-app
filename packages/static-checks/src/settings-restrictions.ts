import type { Linter } from 'eslint';

const CHILD_PROCESS_CLIENT_FILE = 'apps/server/src/child-process/child-process.client.ts';

const settingsMessage = 'Read the setting from the config that app.config.ts builds from Varlock.';

const childProcessMessage = 'ChildProcessClient reads only PATH from process.env.';

const processEnvProperties = [
  { object: 'process', property: 'env', message: settingsMessage },
  { object: 'globalThis', property: 'process', message: settingsMessage },
];

const processImports = [
  { name: 'process', message: settingsMessage },
  { name: 'node:process', message: settingsMessage },
];

const processEnvPathRead =
  'MemberExpression[computed=false][property.name="PATH"] > ' +
  'MemberExpression.object[computed=false][property.name="env"] > Identifier.object';

const childProcessRestrictions = [
  {
    selector: `Identifier[name="process"]:not(${processEnvPathRead})`,
    message: childProcessMessage,
  },
];

export const settingsRestrictionConfigs: Linter.Config[] = [
  {
    files: ['apps/server/src/**/*.ts', 'apps/server/bin/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { paths: processImports }],
    },
  },
  {
    files: ['apps/server/src/**/*.ts', 'apps/server/bin/**/*.ts'],
    ignores: [CHILD_PROCESS_CLIENT_FILE],
    rules: {
      'no-restricted-properties': ['error', ...processEnvProperties],
    },
  },
  {
    files: [CHILD_PROCESS_CLIENT_FILE],
    rules: {
      'no-restricted-syntax': ['error', ...childProcessRestrictions],
    },
  },
];
