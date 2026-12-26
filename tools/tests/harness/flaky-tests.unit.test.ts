import { describe, expect, it } from 'vitest';

import {
  findFlakyTests,
  isTicketOfTest,
  writeTicketBody,
  writeTicketTitle,
} from '../../harness/flaky-tests.domain';

const RUN_URL = 'https://github.com/o/r/actions/runs/500';

describe('finding the flaky tests of a run', () => {
  it('reads the file, the name, and the first error from the notes of the run', () => {
    const summary = [
      '  1 flaky',
      '    [chromium] › e2e/tasks.e2e.test.ts:12:3 › tasks › adds a task ─────',
      '  3 passed (1.2m)',
    ];
    const failure = [
      '  1) [chromium] › e2e/tasks.e2e.test.ts:12:3 › tasks › adds a task ─────',
      '    Error: no task',
      '',
      '      12 | expect(task)',
      '        at e2e/tasks.e2e.test.ts:12:3',
    ];
    const failureTitle = '[chromium] › e2e/tasks.e2e.test.ts:12:3 › tasks › adds a task';
    const annotations = [
      { level: 'notice', title: '🎭 Playwright Run Summary', message: summary.join('\n') },
      { level: 'failure', title: failureTitle, message: failure.join('\n') },
    ];

    expect(findFlakyTests(annotations)).toEqual([
      {
        file: 'e2e/tasks.e2e.test.ts',
        name: 'tasks › adds a task',
        error: 'Error: no task\n\n  12 | expect(task)\n    at e2e/tasks.e2e.test.ts:12:3',
      },
    ]);
  });

  it('leaves out a test that failed both times', () => {
    const summary = [
      '  1 failed',
      '    [chromium] › e2e/run.e2e.test.ts:5:1 › starts a run ',
      '  2 flaky',
      '    [chromium] › e2e/tasks.e2e.test.ts:12:3 › adds a task ',
      '    [chromium] › e2e/tasks.e2e.test.ts:30:3 › removes a task ',
      '  1 skipped',
      '  3 passed (1.2m)',
    ];
    const annotations = [
      { level: 'notice', title: '🎭 Playwright Run Summary', message: summary.join('\n') },
    ];

    const names = findFlakyTests(annotations).map(test => test.name);

    expect(names).toEqual(['adds a task', 'removes a task']);
  });

  it('finds nothing when every test passed on its first try', () => {
    const annotations = [
      { level: 'notice', title: '🎭 Playwright Run Summary', message: '  468 passed (52.1m)' },
    ];

    expect(findFlakyTests(annotations)).toEqual([]);
  });
});

describe('writing the ticket of a flaky test', () => {
  it('says that the error is missing when the run does not show it', () => {
    const test = { file: 'e2e/tasks.e2e.test.ts', name: 'adds a task', error: undefined };

    const body = writeTicketBody(test, RUN_URL);

    expect(body).toContain("The run's page does not show the error of this test.");
    expect(body).toContain(`[a run on \`main\`](${RUN_URL})`);
  });

  it('shortens a name that does not fit in the title, and keeps it whole in the text', () => {
    const name = 'a'.repeat(300);
    const test = { file: 'e2e/tasks.e2e.test.ts', name, error: undefined };

    expect(writeTicketTitle(test)).toBe(`Fix the flaky browser test "${'a'.repeat(226)}…"`);
    expect(writeTicketTitle(test)).toHaveLength(256);
    expect(writeTicketBody(test, RUN_URL)).toContain(`"${name}"`);
  });

  it('belongs only to the test with the same file and name', () => {
    const test = { file: 'e2e/tasks.e2e.test.ts', name: 'adds a task', error: 'Error: no task' };
    const body = writeTicketBody(test, RUN_URL);

    expect(isTicketOfTest(body, { ...test, error: 'Error: too slow' })).toBe(true);
    expect(isTicketOfTest(body, { ...test, name: 'adds a task twice' })).toBe(false);
    expect(isTicketOfTest(body, { ...test, file: 'e2e/run.e2e.test.ts' })).toBe(false);
  });
});
