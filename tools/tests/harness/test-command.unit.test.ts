import { describe, expect, it } from 'vitest';

import { planTestCommands } from '../../harness/test-command.domain';

describe('planning a test run of a stream', () => {
  describe('when the stream runs its tests on the Mac mini', () => {
    it('runs a boundary test of the server there', () => {
      const files = ['apps/server/tests/a.boundary.test.ts'];

      const commands = planTestCommands('macMini', { script: 'test:boundary', files });

      expect(commands).toEqual([
        {
          computer: 'macMini',
          npmArgs: ['run', 'test:boundary', '--', ...files],
          hasTestResults: false,
          needsTurn: true,
        },
      ]);
    });

    it('runs the boundary tests in tools on the MacBook Pro, and the others there', () => {
      const files = ['tools/tests/a.boundary.test.ts', 'apps/server/tests/b.boundary.test.ts'];

      const commands = planTestCommands('macMini', { script: 'test:boundary', files });

      expect(commands.map(({ computer, npmArgs }) => [computer, npmArgs.slice(3)])).toEqual([
        ['macMini', ['apps/server/tests/b.boundary.test.ts']],
        ['macBookPro', ['tools/tests/a.boundary.test.ts']],
      ]);
    });

    it('runs a browser test there, and asks for its results', () => {
      const files = ['e2e/tasks.e2e.test.ts'];

      const commands = planTestCommands('macMini', { script: 'test:e2e', files });

      expect(commands).toEqual([
        {
          computer: 'macMini',
          npmArgs: ['run', 'test:e2e', '--', ...files],
          hasTestResults: true,
          needsTurn: true,
        },
      ]);
    });

    it('runs a component test on the MacBook Pro right away', () => {
      const files = ['apps/client/tests/A.component.test.tsx'];

      const commands = planTestCommands('macMini', { script: 'test:component', files });

      expect(commands).toEqual([
        {
          computer: 'macBookPro',
          npmArgs: ['run', 'test:component', '--', 'tests/A.component.test.tsx'],
          hasTestResults: false,
          needsTurn: false,
        },
      ]);
    });
  });

  describe('when the stream runs its tests on the MacBook Pro', () => {
    it('runs every file in one command there', () => {
      const files = ['tools/tests/a.boundary.test.ts', 'apps/server/tests/b.boundary.test.ts'];

      const commands = planTestCommands('macBookPro', { script: 'test:boundary', files });

      expect(commands.map(({ computer, npmArgs }) => [computer, npmArgs.slice(3)])).toEqual([
        ['macBookPro', files],
      ]);
    });
  });
});
