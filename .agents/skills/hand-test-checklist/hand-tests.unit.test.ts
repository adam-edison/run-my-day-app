import { describe, expect, it } from 'vitest';
import { caseKey, pageCases } from './hand-tests.mts';

describe('showing hand-test cases on the page', () => {
  it('shows the copy address in every line of a case', () => {
    const written = {
      title: 'Open http://localhost:3100',
      preconditions: 'Sign in at http://localhost:3100.',
      steps: ['Open http://localhost:3100/tasks.', 'Open http://localhost:3300/archive.'],
      expected: ['http://localhost:3100/archive lists the task.'],
    };

    const [shown] = pageCases([written], 'http://localhost:3200');

    expect(shown?.testCase).toEqual({
      title: 'Open http://localhost:3200',
      preconditions: 'Sign in at http://localhost:3200.',
      steps: ['Open http://localhost:3200/tasks.', 'Open http://localhost:3200/archive.'],
      expected: ['http://localhost:3200/archive lists the task.'],
    });
  });

  it('keys each case by the text as written, whatever the copy address', () => {
    const written = {
      title: 'Archive a task',
      preconditions: '',
      steps: ['Open http://localhost:3100/tasks.'],
      expected: ['The task is archived.'],
    };

    const onFirstCopy = pageCases([written], 'http://localhost:3200');
    const onSecondCopy = pageCases([written], 'http://localhost:3400');

    expect(onFirstCopy[0]?.key).toBe(caseKey(written));
    expect(onSecondCopy[0]?.key).toBe(caseKey(written));
  });
});
