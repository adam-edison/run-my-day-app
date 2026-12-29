import { describe, expect, it } from 'vitest';

import { type RunStep, toRunNoFit } from '../../src/routine-run/routine-run';

const now = Date.parse('2026-12-28T07:54:00.000Z');

const step: RunStep = {
  entryKey: 'stretch',
  routines: [],
  taskId: 'stretch',
  taskTitle: 'Stretch',
  completionCount: 0,
  stepId: 'stretch',
  stepTitle: 'Stretch',
  estimateSeconds: 900,
  waitForDone: false,
  loopNumber: 1,
  loopCount: 1,
  group: null,
};

describe('the steps that do not fit', () => {
  it('counts the 3 steps after the 1 that you did, and says when "Morning" ends', () => {
    const texts = toRunNoFit(
      {
        name: 'Morning',
        steps: [step, step, step, step],
        currentIndex: 1,
        blockEndsAt: Date.parse('2026-12-28T08:00:00.000Z'),
        bufferMinutes: 0,
        nextBlock: null,
      },
      now
    );

    expect(texts).toEqual({
      title: 'Remaining 3 steps do not fit',
      timeText: '6 min',
      stopText: 'Morning ends in 6 min',
    });
  });

  it('names "Workout" when it starts before "Morning" ends', () => {
    const texts = toRunNoFit(
      {
        name: 'Morning',
        steps: [step],
        currentIndex: 0,
        blockEndsAt: Date.parse('2026-12-28T08:30:00.000Z'),
        bufferMinutes: 0,
        nextBlock: { name: 'Workout', startsAt: Date.parse('2026-12-28T08:00:00.000Z') },
      },
      now
    );

    expect(texts.stopText).toBe('Workout starts in 6 min');
  });

  it('names the end of "Morning" when its buffer starts before "Workout"', () => {
    const texts = toRunNoFit(
      {
        name: 'Morning',
        steps: [step],
        currentIndex: 0,
        blockEndsAt: Date.parse('2026-12-28T08:04:00.000Z'),
        bufferMinutes: 5,
        nextBlock: { name: 'Workout', startsAt: Date.parse('2026-12-28T08:00:00.000Z') },
      },
      now
    );

    expect(texts.stopText).toBe('Morning ends in 10 min');
  });

  it('says when the next block starts for the last step of your own run', () => {
    const texts = toRunNoFit(
      {
        name: 'Laundry',
        steps: [step],
        currentIndex: 0,
        blockEndsAt: null,
        bufferMinutes: 0,
        nextBlock: { name: 'Workout', startsAt: Date.parse('2026-12-28T07:57:30.000Z') },
      },
      now
    );

    expect(texts).toEqual({
      title: 'Remaining step does not fit',
      timeText: '4 min',
      stopText: 'Workout starts in 4 min',
    });
  });
});
