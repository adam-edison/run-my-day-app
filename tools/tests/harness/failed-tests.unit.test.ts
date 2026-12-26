import { describe, expect, it } from 'vitest';

import { findFailedTestFiles, updateFailedTests } from '../../harness/failed-tests.domain';

describe('the failed test files in the output of a run', () => {
  it.each([
    {
      runner: 'Vitest',
      line: ' FAIL   boundary  tools/tests/harness/a.boundary.test.ts > stops it',
      file: 'tools/tests/harness/a.boundary.test.ts',
    },
    {
      runner: 'Vitest with its marks',
      line: ' FAIL  |unit| packages/core/tests/a.unit.test.ts > a run > pauses',
      file: 'packages/core/tests/a.unit.test.ts',
    },
    {
      runner: 'Jest',
      line: 'FAIL tests/task/components/QuickAdd.component.test.tsx (5.2 s)',
      file: 'apps/client/tests/task/components/QuickAdd.component.test.tsx',
    },
    {
      runner: 'Playwright',
      line: '  1) [chromium] \u203a e2e/step-rows.e2e.test.ts:104:3 \u203a drags',
      file: 'e2e/step-rows.e2e.test.ts',
    },
  ])('finds the file that $runner names', ({ line, file }) => {
    expect(findFailedTestFiles(`Starting\n${line}\nDone`)).toEqual([file]);
  });

  it('names a file with two failed tests once, and leaves out passed files and colors', () => {
    const output = [
      '\u001B[31m FAIL \u001B[39m  unit  packages/core/tests/a.unit.test.ts > first',
      '\u001B[31m FAIL \u001B[39m  unit  packages/core/tests/a.unit.test.ts > second',
      ' \u2713  unit  packages/core/tests/b.unit.test.ts (3 tests) 5ms',
    ].join('\n');

    expect(findFailedTestFiles(output)).toEqual(['packages/core/tests/a.unit.test.ts']);
  });
});

describe('the list of failed test files after a run', () => {
  it('drops a file that passes now, keeps one that did not run, and adds a new failure', () => {
    const before = ['a.unit.test.ts', 'b.unit.test.ts'];

    const after = updateFailedTests(before, {
      ran: ['a.unit.test.ts', 'c.unit.test.ts'],
      failed: ['c.unit.test.ts'],
    });

    expect(after).toEqual(['b.unit.test.ts', 'c.unit.test.ts']);
  });
});
