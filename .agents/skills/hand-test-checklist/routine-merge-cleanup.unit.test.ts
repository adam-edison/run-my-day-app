import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  callsOf,
  linesOf,
  makePlaces,
  makeRoutine,
  mergedAnswers,
  writeMergedCopy,
} from './routine-fakes';
import { routineSections } from './routine-sections.mts';
import { runRoutineSteps } from './routine-steps.mts';

describe('cleaning up after a merge', () => {
  it('stops the copy, removes its worktree and branch, and drops it from both lists', async () => {
    const places = makePlaces();
    writeMergedCopy(places);
    const routine = makeRoutine(places, { answers: mergedAnswers() });

    await runRoutineSteps(routine);

    expect(callsOf(routine)).toEqual(
      expect.arrayContaining([
        'stop copy 4242',
        `git worktree remove /w/384 in ${places.mainCheckout}`,
        `git branch -d 384-repeat-a-task in ${places.mainCheckout}`,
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
    writeMergedCopy(places);
    const refusal = new Error("error: the branch '384-repeat-a-task' is not fully merged");
    const answers = mergedAnswers({ 'git branch -d': refusal });
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(
      callsOf(routine).filter(call => call.includes('--force') || call.includes(' -D '))
    ).toEqual([]);
    const leftovers = routineSections(places, []).leftovers;
    expect(leftovers).toContain('<h1>Left after merges</h1>');
    expect(leftovers).toContain('Branch 384-repeat-a-task');
    expect(leftovers).toContain('is not fully merged');
  });

  it('does not stop a process that is no longer the copy', async () => {
    const places = makePlaces();
    writeMergedCopy(places);
    const routine = makeRoutine(places, {
      answers: mergedAnswers({ 'ps -p 4242': 'node other.js' }),
    });

    await runRoutineSteps(routine);

    expect(callsOf(routine)).not.toContain('stop copy 4242');
    expect(linesOf(routine)).toEqual(['AUTO CLEANUP 529']);
  });

  it('leaves a merged pull request alone when it has no copy and no merge entry', async () => {
    const places = makePlaces();
    const answers = mergedAnswers();
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.startsWith('git worktree remove'))).toEqual([]);
    expect(linesOf(routine)).toEqual([]);
  });
});
