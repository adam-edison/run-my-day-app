import { RuleTester } from 'eslint';

import requireLayerFileSuffix from '../../src/eslint-rules/require-layer-file-suffix';

const ruleTester = new RuleTester();

const options = [{ suffixes: ['service', 'script'] }];

ruleTester.run('require-layer-file-suffix', requireLayerFileSuffix, {
  valid: [
    {
      name: 'accepts a file with an allowed suffix',
      code: 'export const health = 1;',
      filename: '/repo/apps/server/src/health/health.service.ts',
      options,
    },
    {
      name: 'accepts any suffix in the list',
      code: 'export const health = 1;',
      filename: '/repo/apps/server/bin/maintain-database.script.ts',
      options,
    },
  ],
  invalid: [
    {
      name: 'reports a file without a suffix',
      code: 'export const health = 1;',
      filename: '/repo/apps/server/src/backup/hourly-backup.ts',
      options,
      errors: [
        { message: 'End the file name in one of these layer suffixes: .service.ts, .script.ts.' },
      ],
    },
    {
      name: 'reports a suffix that is not allowed',
      code: 'export const health = 1;',
      filename: '/repo/apps/server/src/backup/backup-status.client.ts',
      options,
      errors: [
        { message: 'End the file name in one of these layer suffixes: .service.ts, .script.ts.' },
      ],
    },
  ],
});
