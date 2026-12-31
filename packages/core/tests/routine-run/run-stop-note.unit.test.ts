import { describe, expect, it } from 'vitest';

import { listRunStopNotes } from '../../src/routine-run/routine-run';

const now = Date.parse('2026-12-28T07:54:00.000Z');

const run = {
  name: 'Morning',
  steps: [],
  currentIndex: 0,
  viewEndsAt: Infinity,
  blockEndsAt: Date.parse('2026-12-28T08:00:00.000Z'),
  bufferMinutes: 0,
  nextBlock: null,
  currentCountsFrom: now,
  currentEndsAt: now + 900_000,
  pausedAt: null,
  isOvertime: false,
};

describe('the line about a step that needs more time than is left', () => {
  it('names the end of "Morning" in 6 min, and the 15 min that the step needs', () => {
    const notes = listRunStopNotes(run, now);

    expect(notes).toEqual([
      { blockName: 'Morning', stopText: 'ends in 6 min,', needText: 'this needs 15 min' },
    ]);
  });

  it('names "Workout" when it starts before "Morning" ends', () => {
    const blockEndsAt = Date.parse('2026-12-28T08:30:00.000Z');
    const nextBlock = { name: 'Workout', startsAt: Date.parse('2026-12-28T08:00:00.000Z') };

    const notes = listRunStopNotes({ ...run, blockEndsAt, nextBlock }, now);

    expect(notes).toMatchObject([{ blockName: 'Workout', stopText: 'starts in 6 min,' }]);
  });

  it('names the end and the buffer of "Morning" when the buffer starts before "Workout"', () => {
    const blockEndsAt = Date.parse('2026-12-28T08:04:00.000Z');
    const nextBlock = { name: 'Workout', startsAt: Date.parse('2026-12-28T08:00:00.000Z') };

    const notes = listRunStopNotes({ ...run, blockEndsAt, bufferMinutes: 5, nextBlock }, now);

    expect(notes).toEqual([
      {
        blockName: 'Morning',
        stopText: 'ends in 10 min,',
        needText: 'with a buffer of 5 min, this needs 15 min',
      },
    ]);
  });

  it('names the start of the next block for your own run', () => {
    const nextBlock = { name: 'Workout', startsAt: Date.parse('2026-12-28T07:57:30.000Z') };

    const notes = listRunStopNotes({ ...run, name: 'Laundry', blockEndsAt: null, nextBlock }, now);

    expect(notes).toEqual([
      { blockName: 'Workout', stopText: 'starts in 3 min,', needText: 'this needs 15 min' },
    ]);
  });

  it('shows no line for "Draft" with 18 min left at 09:10 in a block until 09:30', () => {
    const start = Date.parse('2026-12-16T09:10:00.000Z');
    const blockEndsAt = Date.parse('2026-12-16T09:30:00.000Z');
    const currentEndsAt = start + 1_080_000;

    const notes = listRunStopNotes(
      { ...run, blockEndsAt, currentCountsFrom: start, currentEndsAt },
      start
    );

    expect(notes).toEqual([]);
  });

  it('shows no line for a step that ends exactly when "Morning" ends', () => {
    const notes = listRunStopNotes({ ...run, currentEndsAt: run.blockEndsAt }, now);

    expect(notes).toEqual([]);
  });

  it('shows the line during a pause that lasts until the step no longer fits', () => {
    const paused = { ...run, currentEndsAt: now + 300_000, pausedAt: now };

    const atPause = listRunStopNotes(paused, now);
    const later = listRunStopNotes(paused, now + 120_000);

    expect(atPause).toEqual([]);
    expect(later).toEqual([
      { blockName: 'Morning', stopText: 'ends in 4 min,', needText: 'this needs 5 min' },
    ]);
  });

  it('shows no line for a step in overtime during the buffer', () => {
    const overtime = { ...run, bufferMinutes: 10, currentEndsAt: now - 60_000, isOvertime: true };

    const notes = listRunStopNotes(overtime, now);

    expect(notes).toEqual([]);
  });

  it('says 14 min when 14 min 50 s are left, so that a step of 15 min does not look as if it fits', () => {
    const notes = listRunStopNotes({ ...run, blockEndsAt: now + 890_000 }, now);

    expect(notes).toEqual([
      { blockName: 'Morning', stopText: 'ends in 14 min,', needText: 'this needs 15 min' },
    ]);
  });

  it('says that less than 1 min is left when 50 s are left', () => {
    const notes = listRunStopNotes({ ...run, blockEndsAt: now + 50_000 }, now);

    expect(notes).toMatchObject([{ stopText: 'ends in less than 1 min,' }]);
  });

  it('shows no line for your own run without a next block', () => {
    const notes = listRunStopNotes({ ...run, name: 'Laundry', blockEndsAt: null }, now);

    expect(notes).toEqual([]);
  });
});
