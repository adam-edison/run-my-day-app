import { describe, expect, it } from 'vitest';

import { groupStepDrafts, ungroupDrafts } from '../../src/task-editor/step-group-draft.helpers';

describe('step group drafts', () => {
  it('refuses grouping non-consecutive selected steps', () => {
    const draft = {
      title: 'Workout',
      status: 'ready' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      steps: [
        {
          key: 'a',
          title: 'A',
          estimateSeconds: 60,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
          groupId: null,
        },
        {
          key: 'b',
          title: 'B',
          estimateSeconds: 60,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
          groupId: null,
        },
        {
          key: 'c',
          title: 'C',
          estimateSeconds: 60,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
          groupId: null,
        },
      ],
      due: { date: '', time: '', isOptional: false },
      repeat: null,
    };

    const result = groupStepDrafts(draft, ['a', 'c'], 'g1');

    expect(result).toEqual(draft);
  });

  it('keeps steps in order when a group is ungrouped', () => {
    const draft = {
      title: 'Tabata',
      status: 'ready' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [{ key: 'g1', name: 'Round', loopCount: 8, position: 0 }],
      steps: [
        {
          key: 'a',
          title: 'Work',
          estimateSeconds: 20,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
          groupId: 'g1',
        },
        {
          key: 'b',
          title: 'Rest',
          estimateSeconds: 10,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
          groupId: 'g1',
        },
        {
          key: 'c',
          title: 'Set break',
          estimateSeconds: 60,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
          groupId: null,
        },
      ],
      due: { date: '', time: '', isOptional: false },
      repeat: null,
    };

    const result = ungroupDrafts(draft, ['g1']);

    expect(result.groups).toEqual([]);
    expect(result.steps.map(step => [step.title, step.groupId])).toEqual([
      ['Work', null],
      ['Rest', null],
      ['Set break', null],
    ]);
  });
});
