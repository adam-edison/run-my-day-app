import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { findMigrationListProblems, findOldFormatProblems } from '../src/migration-files';

const appsFolder = resolve(import.meta.dirname, '../../../apps');

describe('findOldFormatProblems', () => {
  it.each([
    ['server', 'npm run db:generate'],
    ['client', 'npm run device-db:generate --workspace @run-my-day/client'],
  ])('finds no migration in the old format in the %s', (app, generateCommand) => {
    const migrationsFolder = join(appsFolder, app, 'drizzle');
    const entries = readdirSync(migrationsFolder, { withFileTypes: true });
    const files = entries.flatMap(entry =>
      entry.isDirectory()
        ? readdirSync(join(migrationsFolder, entry.name)).map(file => `${entry.name}/${file}`)
        : [entry.name]
    );

    const problems = findOldFormatProblems(files, generateCommand);

    expect(problems).toEqual([]);
  });

  it('names each file in the old format, and the command that makes the change again', () => {
    const files = [
      '0070_habit.sql',
      'meta/_journal.json',
      '20270103195320_blocks_calendars/migration.sql',
      '20270103195320_blocks_calendars/snapshot.json',
      '20270105080000_rev-habit/migration.sql',
    ];

    const problems = findOldFormatProblems(files, 'npm run db:generate');

    expect(problems).toEqual([
      '0070_habit.sql is in the old format of Drizzle 0.45. Save the SQL that you wrote by hand, ' +
        'and delete the file. Run "npm run db:generate" to make the change again, and add the ' +
        'saved SQL to the new file. When no table changed, run "npm run db:generate -- --custom".',
      'meta/_journal.json is in the old format of Drizzle 0.45. Save the SQL that you wrote by ' +
        'hand, and delete the file. Run "npm run db:generate" to make the change again, and add ' +
        'the saved SQL to the new file. ' +
        'When no table changed, run "npm run db:generate -- --custom".',
    ]);
  });
});

describe('findMigrationListProblems', () => {
  it('finds each migration of the app exactly once in migrations.js', () => {
    const migrationsFolder = join(appsFolder, 'client/drizzle');
    const entries = readdirSync(migrationsFolder, { withFileTypes: true });
    const folders = entries.filter(entry => entry.isDirectory()).map(entry => entry.name);
    const listText = readFileSync(join(migrationsFolder, 'migrations.js'), 'utf8');

    const problems = findMigrationListProblems(folders, listText);

    expect(folders).not.toEqual([]);
    expect(problems).toEqual([]);
  });

  it('finds a listed migration with a hyphen in its name', () => {
    const listText = `
      import m0000 from './20270105080000_rev-habit/migration.sql';
      export default { migrations: { '20270105080000_rev-habit': m0000 } };
    `;

    const problems = findMigrationListProblems(['20270105080000_rev-habit'], listText);

    expect(problems).toEqual([]);
  });

  it('names a migration that a merge left out of the list', () => {
    const listText = `
      import m0000 from './20270105080000_habit/migration.sql';
      export default { migrations: { '20270105080000_habit': m0000 } };
    `;

    const problems = findMigrationListProblems(
      ['20270105080000_habit', '20270105090000_goal'],
      listText
    );

    expect(problems).toEqual([
      'migrations.js does not list 20270105090000_goal exactly once. Run "npm exec ' +
        '--workspace @run-my-day/client -- drizzle-kit up" to write the list again.',
    ]);
  });

  it('names both migrations that a merge gave the same number', () => {
    const listText = `
      import m0000 from './20270105080000_habit/migration.sql';
      import m0000 from './20270105090000_goal/migration.sql';
      export default {
        migrations: { '20270105080000_habit': m0000, '20270105090000_goal': m0000 },
      };
    `;

    const problems = findMigrationListProblems(
      ['20270105080000_habit', '20270105090000_goal'],
      listText
    );

    expect(problems).toEqual([
      expect.stringContaining('20270105080000_habit'),
      expect.stringContaining('20270105090000_goal'),
    ]);
  });
});
