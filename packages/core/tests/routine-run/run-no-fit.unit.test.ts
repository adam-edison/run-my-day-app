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

describe('the step that does not fit', () => {
  it('names the step after the 1 that you did, the 15 min that it needs, and the end of "Morning"', () => {
    const texts = toRunNoFit(
      {
        name: 'Morning',
        steps: [{ ...step, stepTitle: 'Make bed' }, step],
        currentIndex: 1,
        blockEndsAt: Date.parse('2026-12-28T08:00:00.000Z'),
        bufferMinutes: 0,
        nextBlock: null,
      },
      now
    );

    expect(texts).toEqual({
      stepTitle: 'Stretch',
      needText: 'Does not fit: it needs 15 min',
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

  it('names the end and the buffer of "Morning" when the buffer starts before "Workout"', () => {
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

    expect(texts.stopText).toBe('Morning ends in 10 min, with a buffer of 5 min');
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
      stepTitle: 'Stretch',
      needText: 'Does not fit: it needs 15 min',
      timeText: '3 min',
      stopText: 'Workout starts in 3 min',
    });
  });

  it('counts only the 3 min that are left of an interrupted step of 15 min', () => {
    const texts = toRunNoFit(
      {
        name: 'Morning',
        steps: [{ ...step, elapsedSeconds: 720 }],
        currentIndex: 0,
        blockEndsAt: Date.parse('2026-12-28T07:56:00.000Z'),
        bufferMinutes: 0,
        nextBlock: null,
      },
      now
    );

    expect(texts.needText).toBe('Does not fit: it needs 3 min');
  });

  it('says 14 min when 14 min 50 s are left, so that a step of 15 min does not look as if it fits', () => {
    const texts = toRunNoFit(
      {
        name: 'Morning',
        steps: [step],
        currentIndex: 0,
        blockEndsAt: now + 890_000,
        bufferMinutes: 0,
        nextBlock: null,
      },
      now
    );

    expect(texts.needText).toBe('Does not fit: it needs 15 min');
    expect(texts.stopText).toBe('Morning ends in 14 min');
  });

  it('says that less than 1 min is left when 50 s are left', () => {
    const texts = toRunNoFit(
      {
        name: 'Morning',
        steps: [step],
        currentIndex: 0,
        blockEndsAt: now + 50_000,
        bufferMinutes: 0,
        nextBlock: null,
      },
      now
    );

    expect(texts.stopText).toBe('Morning ends in less than 1 min');
  });
});
