import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readHandTest, writeJson } from './hand-tests.mts';
import {
  callsOf,
  linesOf,
  makePlaces,
  makeRoutine,
  pullRequestList,
  worktreeList,
} from './routine-fakes';
import { runRoutineSteps } from './routine-steps.mts';

describe('starting copies for ready pull requests', () => {
  it('builds the branch and starts its copy on the next free port', async () => {
    const places = makePlaces();
    writeFileSync(`${places.handTestsFolder}/test-steps-600.md`, '# Hand test for #600: Archive\n');
    writeJson(places.copiesFile, { '384': 'http://localhost:3200' });
    writeJson(`${places.copyFilesFolder}/3300.json`, { pid: 1, worktree: '/w/519', port: 3300 });
    const answers = {
      'gh pr list --state open': pullRequestList([{ number: 601, branch: '600-archive' }]),
      'git worktree list': worktreeList([{ path: '/w/600', branch: '600-archive' }]),
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.includes('/w/600'))).toEqual([
      'npm install in /w/600',
      'npm run build:web in /w/600',
      `start copy /w/600 3400 ${places.copyLogsFolder}/copy-600.log`,
    ]);
    expect(JSON.parse(readFileSync(places.copiesFile, 'utf8'))).toEqual({
      '384': 'http://localhost:3200',
      '600': 'http://localhost:3400',
    });
    expect(linesOf(routine)).toEqual(['AUTO COPY 600 http://localhost:3400']);
  });

  it('points every localhost address in the steps file at the new copy', async () => {
    const places = makePlaces();
    const steps = `${places.handTestsFolder}/test-steps-600.md`;
    writeFileSync(
      steps,
      '# Hand test for #600: Archive\n\n' +
        'Preconditions: Open http://localhost:3100.\n\n' +
        '1. Open http://localhost:3200/tasks.\n'
    );
    const answers = {
      'gh pr list --state open': pullRequestList([{ number: 601, branch: '600-archive' }]),
      'git worktree list': worktreeList([{ path: '/w/600', branch: '600-archive' }]),
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(readFileSync(steps, 'utf8')).toBe(
      '# Hand test for #600: Archive\n\n' +
        'Preconditions: Open http://localhost:3200.\n\n' +
        '1. Open http://localhost:3200/tasks.\n'
    );
  });

  it('shows the copy address in every step and expected line of the page', async () => {
    const places = makePlaces();
    writeFileSync(
      `${places.handTestsFolder}/test-steps-600.md`,
      '# Hand test for #600: Archive\n\n' +
        'Preconditions: Open http://localhost:3100.\n\n' +
        '## 1. Archive a task\n\n' +
        'Steps:\n1. Open http://localhost:3100/tasks.\n\n' +
        'Expected:\n- http://localhost:3100/archive lists the task.\n'
    );
    const answers = {
      'gh pr list --state open': pullRequestList([{ number: 601, branch: '600-archive' }]),
      'git worktree list': worktreeList([{ path: '/w/600', branch: '600-archive' }]),
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(readHandTest(places, '600').cases).toEqual([
      {
        title: 'Archive a task',
        preconditions: '',
        steps: ['Open http://localhost:3200/tasks.'],
        expected: ['http://localhost:3200/archive lists the task.'],
      },
    ]);
  });

  it('leaves the steps file alone when the copy does not start', async () => {
    const places = makePlaces();
    const steps = `${places.handTestsFolder}/test-steps-600.md`;
    const text = '# Hand test for #600: Archive\n\nPreconditions: Open http://localhost:3100.\n';
    writeFileSync(steps, text);
    const answers = {
      'gh pr list --state open': pullRequestList([{ number: 601, branch: '600-archive' }]),
      'git worktree list': worktreeList([{ path: '/w/600', branch: '600-archive' }]),
    };
    const routine = makeRoutine(places, { answers, copyStarts: false });

    await runRoutineSteps(routine);

    expect(readFileSync(steps, 'utf8')).toBe(text);
  });

  it('does not start a copy for a draft pull request', async () => {
    const places = makePlaces();
    writeFileSync(`${places.handTestsFolder}/test-steps-600.md`, '# Hand test for #600: Archive\n');
    const draft = { number: 601, branch: '600-archive', isDraft: true };
    const answers = {
      'gh pr list --state open': pullRequestList([draft]),
      'git worktree list': worktreeList([{ path: '/w/600', branch: '600-archive' }]),
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.includes('/w/600'))).toEqual([]);
  });

  it('does not start a second copy for a ticket already on the page', async () => {
    const places = makePlaces();
    writeFileSync(`${places.handTestsFolder}/test-steps-600.md`, '# Hand test for #600: Archive\n');
    writeJson(places.copiesFile, { '600': 'http://localhost:3200' });
    const answers = {
      'gh pr list --state open': pullRequestList([{ number: 601, branch: '600-archive' }]),
      'git worktree list': worktreeList([{ path: '/w/600', branch: '600-archive' }]),
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.includes('/w/600'))).toEqual([]);
  });

  it('reports a copy that did not start once, and does not retry the same commit', async () => {
    const places = makePlaces();
    writeFileSync(`${places.handTestsFolder}/test-steps-600.md`, '# Hand test for #600: Archive\n');
    const answers = {
      'gh pr list --state open': pullRequestList([{ number: 601, branch: '600-archive' }]),
      'git worktree list': worktreeList([{ path: '/w/600', branch: '600-archive' }]),
    };
    const routine = makeRoutine(places, { answers, copyStarts: false });

    await runRoutineSteps(routine);
    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.startsWith('start copy'))).toHaveLength(1);
    expect(linesOf(routine)).toEqual([
      `AUTO COPY FAILED 600: see ${places.copyLogsFolder}/copy-600.log`,
    ]);
    expect(existsSync(places.copiesFile)).toBe(false);
  });
});
