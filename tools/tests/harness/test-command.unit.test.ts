import { describe, expect, it } from 'vitest';

import { planTestCommands } from '../../harness/test-command.domain';

describe('planning a test run of a stream', () => {
  describe('when the stream runs its tests on the Mac mini', () => {
    it('runs a boundary test of the server there', () => {
      const path = 'apps/server/tests/a.boundary.test.ts';

      const commands = planTestCommands('macMini', '/work', ['test:boundary', path]);

      expect(commands).toEqual([
        {
          computer: 'macMini',
          npmArgs: ['run', 'test:boundary', '--', path],
          hasTestResults: false,
        },
      ]);
    });

    it('runs a boundary test in tools on the MacBook Pro', () => {
      const path = 'tools/tests/a.boundary.test.ts';

      const commands = planTestCommands('macMini', '/work', ['test:boundary', path]);

      expect(commands).toEqual([
        {
          computer: 'macBookPro',
          npmArgs: ['run', 'test:boundary', '--', path],
          hasTestResults: false,
        },
      ]);
    });

    it('splits a run that names both kinds, and gives both the same options', () => {
      const commands = planTestCommands('macMini', '/work', [
        'test:boundary',
        '--bail=1',
        'tools/tests/a.boundary.test.ts',
        'apps/server/tests/b.boundary.test.ts',
      ]);

      expect(commands.map(({ computer, npmArgs }) => [computer, npmArgs.slice(3)])).toEqual([
        ['macMini', ['--bail=1', 'apps/server/tests/b.boundary.test.ts']],
        ['macBookPro', ['--bail=1', 'tools/tests/a.boundary.test.ts']],
      ]);
    });

    it('splits a run that names no file', () => {
      const commands = planTestCommands('macMini', '/work', ['test:boundary']);

      expect(commands.map(({ computer, npmArgs }) => [computer, npmArgs.slice(3)])).toEqual([
        ['macMini', ['apps/', 'packages/']],
        ['macBookPro', ['tools/']],
      ]);
    });

    it.each(['./tools/tests/a.boundary.test.ts', '/work/tools/tests/a.boundary.test.ts'])(
      'keeps %s on the MacBook Pro, as a path from the root of the worktree',
      path => {
        const commands = planTestCommands('macMini', '/work', ['test:boundary', path]);

        expect(commands.map(({ computer, npmArgs }) => [computer, npmArgs.slice(3)])).toEqual([
          ['macBookPro', ['tools/tests/a.boundary.test.ts']],
        ]);
      }
    );

    it('keeps the value of an option next to its option', () => {
      const commands = planTestCommands('macMini', '/work', [
        'test:boundary',
        'apps/server/tests/b.boundary.test.ts',
        '-t',
        'saves a task',
      ]);

      expect(commands.map(({ npmArgs }) => npmArgs.slice(3))).toEqual([
        ['-t', 'saves a task', 'apps/server/tests/b.boundary.test.ts'],
      ]);
    });

    it.each(['task-grants', '/other/apps/server/tests/b.boundary.test.ts'])(
      'refuses %s, because it is not a path in the worktree',
      word => {
        expect(() => planTestCommands('macMini', '/work', ['test:boundary', word])).toThrow(
          `"${word}" is not a test file of /work. Give the path of each test file`
        );
      }
    );

    it('runs a browser test there, and asks for its results', () => {
      const commands = planTestCommands('macMini', '/work', ['test:e2e', 'e2e/tasks.e2e.test.ts']);

      expect(commands).toEqual([
        {
          computer: 'macMini',
          npmArgs: ['run', 'test:e2e', '--', 'e2e/tasks.e2e.test.ts'],
          hasTestResults: true,
        },
      ]);
    });
  });

  describe('when the stream runs its tests on the MacBook Pro', () => {
    it('runs every file in one command there', () => {
      const commands = planTestCommands('macBookPro', '/work', [
        'test:boundary',
        'tools/a.ts',
        'apps/b.ts',
      ]);

      expect(commands.map(({ computer, npmArgs }) => [computer, npmArgs.slice(3)])).toEqual([
        ['macBookPro', ['tools/a.ts', 'apps/b.ts']],
      ]);
    });
  });

  describe('when the script needs no containers', () => {
    it('refuses it, and says how to run it', () => {
      expect(() => planTestCommands('macMini', '/work', ['test:unit'])).toThrow(
        'Name test:boundary or test:e2e, and then its test files. ' +
          'Every other test runs with its own package script.'
      );
    });
  });
});
