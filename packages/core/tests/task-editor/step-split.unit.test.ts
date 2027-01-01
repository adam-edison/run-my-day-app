import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import {
  changeStepPartCount,
  splitStepDraft,
  toStepPartCount,
  toStepParts,
  toStepSplitErrors,
} from '../../src/task-editor/step-split.helpers';
import { toKeyMaker, toOutline, toTaskDraft } from '../_fixtures/task-editor/task-draft';

const cleaner: StepDraft = {
  key: 'cleaner',
  title: 'Run the cleaner',
  estimateSeconds: 900,
  loopCount: 1,
  waitForDone: false,
  groupId: null,
  status: 'ready',
  timeSpentSeconds: null,
  finishedRounds: 0,
  finishedLoops: 0,
};

describe('the new steps that a split offers', () => {
  it('splits 15 min into 8 min and 7 min with a limit of 10 min', () => {
    const count = toStepPartCount(900, { unit: 'minutes', count: 10 });

    expect(toStepParts({ title: 'Run the cleaner', estimateSeconds: 900 }, count)).toEqual([
      { title: 'Run the cleaner 1', estimateSeconds: 480 },
      { title: 'Run the cleaner 2', estimateSeconds: 420 },
    ]);
  });

  it.each([
    { name: 'no limit', limit: null },
    { name: 'a limit of 3 tasks', limit: { unit: 'tasks' as const, count: 3 } },
    { name: 'a limit that the step fits', limit: { unit: 'minutes' as const, count: 60 } },
  ])('offers 2 steps with $name', ({ limit }) => {
    expect(toStepPartCount(900, limit)).toBe(2);
  });

  it.each([
    { length: '15 min 30 s', seconds: 930, limit: 8, parts: [480, 450] },
    { length: '25 min', seconds: 1500, limit: 10, parts: [540, 480, 480] },
    { length: '20 min', seconds: 1200, limit: 10, parts: [600, 600] },
    { length: '90 s', seconds: 90, limit: 1, parts: [45, 45] },
    { length: '61 s', seconds: 61, limit: 1, parts: [31, 30] },
  ])(
    'keeps each part of a step of $length within a limit of $limit min',
    ({ seconds, limit, parts }) => {
      const count = toStepPartCount(seconds, { unit: 'minutes', count: limit });
      const offered = toStepParts({ title: 'Drive', estimateSeconds: seconds }, count);

      expect(offered.map(part => part.estimateSeconds)).toEqual(parts);
    }
  );

  it('makes the lengths equal again with 3 steps, and keeps the name that you typed', () => {
    const typed = [
      { title: 'Load the cleaner', estimateSeconds: 60 },
      { title: 'Run the cleaner 2', estimateSeconds: 840 },
    ];

    expect(
      changeStepPartCount({ title: 'Run the cleaner', estimateSeconds: 900 }, typed, 3)
    ).toEqual([
      { title: 'Load the cleaner', estimateSeconds: 300 },
      { title: 'Run the cleaner 2', estimateSeconds: 300 },
      { title: 'Run the cleaner 3', estimateSeconds: 300 },
    ]);
  });
});

describe('splitting a step of a task', () => {
  it('puts the new steps in the place of the old step, inside its group', () => {
    const draft = toTaskDraft(
      [
        { ...cleaner, key: 'filter', title: 'Empty filter', groupId: 'machine' },
        { ...cleaner, groupId: 'machine' },
        { ...cleaner, key: 'rinse', title: 'Rinse', groupId: 'machine' },
        { ...cleaner, key: 'door', title: 'Wipe door' },
      ],
      [{ key: 'machine', name: 'Machine', loopCount: 1, position: 0, parentGroupId: null }]
    );

    const split = splitStepDraft(draft, {
      key: 'cleaner',
      parts: [
        { title: ' Load ', estimateSeconds: 480 },
        { title: 'Run', estimateSeconds: 420 },
      ],
      toKey: toKeyMaker('new'),
    });

    expect(toOutline(split)).toEqual([
      'Machine: Empty filter',
      'Machine: Load',
      'Machine: Run',
      'Machine: Rinse',
      'Wipe door',
    ]);
  });

  it('gives each new step every setting of the old step', () => {
    const settings = {
      loopCount: 3,
      waitForDone: true,
      announcesStart: false,
      runsInBackground: true,
      music: { type: 'silence' as const },
    };
    const draft = toTaskDraft([{ ...cleaner, ...settings }]);

    const split = splitStepDraft(draft, {
      key: 'cleaner',
      parts: [
        { title: 'Load', estimateSeconds: 480 },
        { title: 'Run', estimateSeconds: 420 },
      ],
      toKey: toKeyMaker('new'),
    });

    expect(split.steps).toMatchObject([
      { key: 'cleaner', title: 'Load', estimateSeconds: 480, ...settings },
      { key: 'new-0', title: 'Run', estimateSeconds: 420, ...settings },
    ]);
  });

  it('keeps the 12 min that an Interrupted step already ran with the first new step', () => {
    const draft = toTaskDraft([
      {
        ...cleaner,
        estimateSeconds: 1800,
        status: 'interrupted',
        elapsedSeconds: 720,
        timeSpentSeconds: 720,
      },
    ]);

    const split = splitStepDraft(draft, {
      key: 'cleaner',
      parts: [
        { title: 'Run the cleaner 1', estimateSeconds: 900 },
        { title: 'Run the cleaner 2', estimateSeconds: 900 },
      ],
      toKey: toKeyMaker('new'),
    });

    expect(split.steps).toMatchObject([
      { status: 'interrupted', elapsedSeconds: 720, timeSpentSeconds: 720 },
      { status: 'ready', timeSpentSeconds: null },
    ]);
    expect(split.steps[1]?.elapsedSeconds ?? 0).toBe(0);
  });

  it('counts the finished loop of the old step for each new step', () => {
    const draft = toTaskDraft([
      { ...cleaner, title: 'Push-ups', estimateSeconds: 120, loopCount: 3, finishedLoops: 1 },
    ]);

    const split = splitStepDraft(draft, {
      key: 'cleaner',
      parts: [
        { title: 'Push-ups 1', estimateSeconds: 60 },
        { title: 'Push-ups 2', estimateSeconds: 60 },
      ],
      toKey: toKeyMaker('new'),
    });

    expect(split.steps).toMatchObject([
      { title: 'Push-ups 1', loopCount: 3, finishedLoops: 1 },
      { title: 'Push-ups 2', loopCount: 3, finishedLoops: 1 },
    ]);
  });
});

describe('the errors of a split', () => {
  it('names the new step that has no name', () => {
    const errors = toStepSplitErrors(toTaskDraft([cleaner]), {
      key: 'cleaner',
      parts: [
        { title: 'Load', estimateSeconds: 480 },
        { title: '  ', estimateSeconds: 420 },
      ],
      toKey: toKeyMaker('new'),
    });

    expect(errors).toEqual([{ partIndex: 1, message: 'Enter a title.' }]);
  });

  it('refuses new steps that make the task longer than 24 hours, and accepts exactly 24 hours', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
    const draft = toTaskDraft([{ ...cleaner, key: stepId }]);
    const split = { key: stepId, toKey: () => '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60' };

    const tooLong = toStepSplitErrors(draft, {
      ...split,
      parts: [
        { title: 'Load', estimateSeconds: 86_400 },
        { title: 'Run', estimateSeconds: 1 },
      ],
    });
    const fitting = toStepSplitErrors(draft, {
      ...split,
      parts: [
        { title: 'Load', estimateSeconds: 86_399 },
        { title: 'Run', estimateSeconds: 1 },
      ],
    });

    expect(tooLong).toEqual([{ partIndex: null, message: 'A task can be at most 24 hours.' }]);
    expect(fitting).toEqual([]);
  });
});
