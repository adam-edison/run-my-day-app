import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { writeJson } from './hand-tests.mts';
import {
  callsOf,
  linesOf,
  makePlaces,
  makeRoutine,
  pullRequestList,
  worktreeList,
} from './routine-fakes';
import { routineSections } from './routine-sections.mts';
import { runRoutineSteps } from './routine-steps.mts';

const COPY_COMMAND = 'node tsx /main/.agents/skills/hand-test-checklist/start-copy.mts /w/384 4100';

describe('cleaning up after a merge', () => {
  it('stops the copy, removes its worktree and branch, and drops it from both lists', async () => {
    const places = makePlaces();
    writeJson(`${places.copyFilesFolder}/4100.json`, { pid: 4242, worktree: '/w/384', port: 4100 });
    writeJson(places.copiesFile, {
      '384': 'http://localhost:4100',
      '519': 'http://localhost:3600',
    });
    writeJson(places.mergeQueueFile, [
      { number: 529, reason: '#384 passed all 6 hand test cases.' },
      { number: 550, reason: '#519 passed all 2 hand test cases.' },
    ]);
    const answers = {
      'gh pr list --state open': pullRequestList([{ number: 550, branch: '519-done-count' }]),
      'gh pr list --state merged': pullRequestList([{ number: 529, branch: '384-repeat' }]),
      'git worktree list': worktreeList([{ path: '/w/384', branch: '384-repeat' }]),
      'ps -p 4242': COPY_COMMAND,
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine)).toEqual(
      expect.arrayContaining([
        'stop copy 4242',
        `git worktree remove /w/384 in ${places.mainCheckout}`,
        `git branch -d 384-repeat in ${places.mainCheckout}`,
      ])
    );
    expect(JSON.parse(readFileSync(places.copiesFile, 'utf8'))).toEqual({
      '519': 'http://localhost:3600',
    });
    expect(JSON.parse(readFileSync(places.mergeQueueFile, 'utf8'))).toEqual([
      { number: 550, reason: '#519 passed all 2 hand test cases.' },
    ]);
    expect(linesOf(routine)).toEqual(['AUTO CLEANUP 529']);
  });

  it('leaves a branch that git refuses to delete and shows it on the page', async () => {
    const places = makePlaces();
    writeJson(places.mergeQueueFile, [
      { number: 529, reason: '#384 passed all 6 hand test cases.' },
    ]);
    const answers = {
      'gh pr list --state merged': pullRequestList([{ number: 529, branch: '384-repeat' }]),
      'git worktree list': worktreeList([{ path: '/w/384', branch: '384-repeat' }]),
      'git branch -d': new Error("error: the branch '384-repeat' is not fully merged"),
      'git merge-tree --write-tree origin/main 384-repeat': 'different-tree',
      'git rev-parse origin/main^{tree}': 'main-tree',
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    const forced = callsOf(routine).filter(call => / (--force|-D) /.test(call));
    expect(forced).toEqual([]);
    const leftovers = (await routineSections(routine, [])).leftovers;
    expect(leftovers).toContain('<h1>Left after merges</h1>');
    expect(leftovers).toContain('Branch 384-repeat');
    expect(leftovers).toContain('is not fully merged');
  });

  it('force-deletes a branch that merges into main with no file changes', async () => {
    const places = makePlaces();
    writeJson(places.mergeQueueFile, [
      { number: 529, reason: '#384 passed all 6 hand test cases.' },
    ]);
    const answers = {
      'gh pr list --state merged': pullRequestList([{ number: 529, branch: '384-repeat' }]),
      'git worktree list': worktreeList([{ path: '/w/384', branch: '384-repeat' }]),
      'git branch -d': new Error("error: the branch '384-repeat' is not fully merged"),
      'git merge-tree --write-tree origin/main 384-repeat': 'same-tree',
      'git rev-parse origin/main^{tree}': 'same-tree',
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine)).toEqual(
      expect.arrayContaining([`git branch -D 384-repeat in ${places.mainCheckout}`])
    );
    expect((await routineSections(routine, [])).leftovers).toBe('');
    expect(linesOf(routine)).toEqual(['AUTO CLEANUP 529']);
  });

  it('drops leftovers whose branch or worktree no longer exists when building the leftovers section', async () => {
    const places = makePlaces();
    writeJson(places.leftoversFile, [
      { kind: 'branch', name: 'gone-branch', reason: 'not fully merged' },
      { kind: 'worktree', name: '/w/gone', reason: 'locked' },
      { kind: 'branch', name: 'kept-branch', reason: 'not fully merged' },
    ]);
    const answers = {
      'git show-ref --verify --quiet refs/heads/gone-branch': new Error('missing'),
      'git show-ref --verify --quiet refs/heads/kept-branch': '',
    };
    const routine = makeRoutine(places, { answers });

    const leftovers = (await routineSections(routine, [])).leftovers;

    expect(leftovers).toContain('Branch kept-branch');
    expect(leftovers).not.toContain('gone-branch');
    expect(leftovers).not.toContain('/w/gone');
    expect(JSON.parse(readFileSync(places.leftoversFile, 'utf8'))).toEqual([
      { kind: 'branch', name: 'kept-branch', reason: 'not fully merged' },
    ]);
  });

  it('does not stop a process that is no longer the copy', async () => {
    const places = makePlaces();
    writeJson(`${places.copyFilesFolder}/4100.json`, { pid: 4242, worktree: '/w/384', port: 4100 });
    writeJson(places.copiesFile, { '384': 'http://localhost:4100' });
    const answers = {
      'gh pr list --state merged': pullRequestList([{ number: 529, branch: '384-repeat' }]),
      'git worktree list': worktreeList([{ path: '/w/384', branch: '384-repeat' }]),
      'ps -p 4242': 'node other.js',
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine)).not.toContain('stop copy 4242');
    expect(JSON.parse(readFileSync(places.copiesFile, 'utf8'))).toEqual({});
    expect(linesOf(routine)).toEqual(['AUTO CLEANUP 529']);
  });

  it('leaves a merged pull request alone when it has no copy and no merge entry', async () => {
    const places = makePlaces();
    const answers = {
      'gh pr list --state merged': pullRequestList([{ number: 529, branch: '384-repeat' }]),
      'git worktree list': worktreeList([{ path: '/w/384', branch: '384-repeat' }]),
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.startsWith('git worktree remove'))).toEqual([]);
    expect(linesOf(routine)).toEqual([]);
  });
});
