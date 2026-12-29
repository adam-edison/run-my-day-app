import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run that is paused on another device', () => {
  it('shows Morning as paused on the laptop while Stretch runs on the phone, and after Stretch completes', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Morning: [toTask('Shower', 30 * 60)],
      Stretch: [toTask('Hamstrings', 5 * 60)],
    });
    laptop.start('Morning');
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    phone.start('Stretch');
    await vi.advanceTimersByTimeAsync(0);
    const whileStretchRuns = laptop.readRunElsewhere();
    await vi.advanceTimersByTimeAsync(5 * MINUTE + SECOND);

    expect(whileStretchRuns).toEqual({
      routineName: 'Stretch',
      isPaused: false,
      pausedRoutineNames: ['Morning'],
    });
    expect(laptop.readRunElsewhere()).toEqual({
      routineName: 'Morning',
      isPaused: true,
      pausedRoutineNames: [],
    });
    expect(phone.read()).toMatchObject({ shown: 'Morning', phase: 'paused' });
  });
});
