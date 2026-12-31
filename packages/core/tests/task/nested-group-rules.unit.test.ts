import { describe, expect, it } from 'vitest';

import {
  toGroupEstimateSeconds,
  toTaskEstimateSeconds,
} from '../../src/task/task-estimate.helpers';
import { toGroupRuleMessages as toMessages } from '../_fixtures/task/group-rule-messages';
import {
  finishLoop,
  toLoopProgressText,
  toLoopsLeft,
  toLoopTotal,
} from '../../src/task/step-loops.helpers';
import { toPushUpWorkout } from '../_fixtures/task/push-up-workout';

const setId = '1b2c3d4e-5f6a-4b7c-8d9e-1f2a3b4c5d6e';
const repId = '2c3d4e5f-6a7b-4c8d-9e0f-3a4b5c6d7e8f';
const thirdId = '3d4e5f6a-7b8c-4d9e-8f1a-4b5c6d7e8f9a';

describe('the length of a group inside a group', () => {
  it('estimates the push-up workout at 5 min', () => {
    const { groups, steps } = toPushUpWorkout();
    const [set, rep] = groups;

    expect(toTaskEstimateSeconds(steps, groups)).toBe(300);
    expect([set, rep].map(group => group && toGroupEstimateSeconds(steps, groups, group))).toEqual([
      300, 40,
    ]);
  });
});

describe('the loops of a step in a group inside a group', () => {
  it('has 29 of 30 loops left after "Down" plays once', () => {
    const [down] = toPushUpWorkout().steps;
    const counts = { roundCount: 10, outerRoundCount: 3 };
    const played = [down].flatMap(step => (step ? [finishLoop(step, counts, 2)] : []));

    expect(played.map(step => toLoopTotal(step, counts))).toEqual([30]);
    expect(played.map(step => toLoopsLeft(step, counts))).toEqual([29]);
    expect(played.map(step => toLoopProgressText(step, counts))).toEqual(['1 of 30']);
  });
});

describe('the rules for a group inside a group', () => {
  it('allows two levels', () => {
    const groups = [
      { id: setId, name: 'Set', loopCount: 3 },
      { id: repId, name: 'Rep', loopCount: 10, parentGroupId: setId },
    ];

    expect(toMessages(groups, [repId, repId, setId])).toEqual([]);
  });

  it('refuses a third level', () => {
    const groups = [
      { id: setId, name: 'Set', loopCount: 3 },
      { id: repId, name: 'Rep', loopCount: 10, parentGroupId: setId },
      { id: thirdId, name: 'Half', loopCount: 2, parentGroupId: repId },
    ];

    expect(toMessages(groups, [thirdId])).toContain(
      'A group inside a group cannot hold another group.'
    );
  });

  it('counts the loops of both groups toward the limit of 24 hours', () => {
    const set = { id: setId, name: 'Set' };
    const rep = { id: repId, name: 'Rep', parentGroupId: setId };
    const thirtyHours = [
      { ...set, loopCount: 3 },
      { ...rep, loopCount: 600 },
    ];
    const mostLoops = [
      { ...set, loopCount: 999 },
      { ...rep, loopCount: 999 },
    ];
    const oneDay = [
      { ...set, loopCount: 288 },
      { ...rep, loopCount: 300 },
    ];

    expect(toMessages(thirtyHours, [repId], 60)).toContain('A group can be at most 24 hours.');
    expect(toMessages(mostLoops, [repId], 1)).toContain('A group can be at most 24 hours.');
    expect(toMessages(oneDay, [repId], 1)).toEqual([]);
  });

  it('refuses an outer group that the task does not have, and a group inside itself', () => {
    const unknown = [{ id: repId, name: 'Rep', loopCount: 10, parentGroupId: setId }];
    const itself = [{ id: repId, name: 'Rep', loopCount: 10, parentGroupId: repId }];

    expect(toMessages(unknown, [repId])).not.toEqual([]);
    expect(toMessages(itself, [repId])).not.toEqual([]);
  });

  it('refuses a step between the steps of an outer group', () => {
    const groups = [
      { id: setId, name: 'Set', loopCount: 3 },
      { id: repId, name: 'Rep', loopCount: 10, parentGroupId: setId },
      { id: thirdId, name: 'Core', loopCount: 2 },
    ];

    expect(toMessages(groups, [repId, thirdId, setId])).not.toEqual([]);
  });
});
