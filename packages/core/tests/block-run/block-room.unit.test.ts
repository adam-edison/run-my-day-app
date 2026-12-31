import { describe, expect, it } from 'vitest';

import {
  isIntoBuffer,
  toOverbookedMinutes,
  toWorkSeconds,
} from '../../src/block-run/block-room.helpers';
import {
  listStepsOf,
  toPlan,
  toRoutineEntry,
  toStepNames,
  toTitledView,
  toWeeklyTask,
} from '../_fixtures/block-run/block-play';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('the buffer of a block', () => {
  it('is in the way of a step that ends at 07:27, and not of a step that ends at 07:25', () => {
    const stops = {
      blockEndsAt: Date.parse('2026-12-16T07:30:00.000Z'),
      bufferMinutes: 5,
      nextBlockStartsAt: null,
    };

    const endsAt0727 = isIntoBuffer(stops, Date.parse('2026-12-16T07:27:00.000Z'));
    const endsAt0725 = isIntoBuffer(stops, Date.parse('2026-12-16T07:25:00.000Z'));

    expect([endsAt0727, endsAt0725]).toEqual([true, false]);
  });

  it('is in the way of nothing without minutes, also for a step that ends after the block', () => {
    const stops = {
      blockEndsAt: Date.parse('2026-12-16T07:30:00.000Z'),
      bufferMinutes: 0,
      nextBlockStartsAt: null,
    };

    const endsAt0735 = isIntoBuffer(stops, Date.parse('2026-12-16T07:35:00.000Z'));

    expect(endsAt0735).toBe(false);
  });

  it('is in the way of nothing when the next block starts before it', () => {
    const stops = {
      blockEndsAt: Date.parse('2026-12-16T07:30:00.000Z'),
      bufferMinutes: 5,
      nextBlockStartsAt: Date.parse('2026-12-16T07:20:00.000Z'),
    };

    const endsAt0727 = isIntoBuffer(stops, Date.parse('2026-12-16T07:27:00.000Z'));

    expect(endsAt0727).toBe(false);
  });
});

describe('the work of a day', () => {
  it('overbooks a block of 30 minutes with 45 minutes of steps by 15 minutes', () => {
    const tasks = [toTask('Shower', 900), toTask('Dress', 900), toTask('Eat', 900)];
    const morning = toRoutineEntry(toRoutine('Morning routine', tasks));
    const steps = listStepsOf(toPlan([morning]), tasks, '2026-12-16T12:00:00.000Z');

    const overMinutes = toOverbookedMinutes(steps, {
      startsAt: Date.parse('2026-12-16T07:00:00.000Z'),
      endsAt: Date.parse('2026-12-16T07:30:00.000Z'),
      bufferMinutes: 0,
    });

    expect(overMinutes).toBe(15);
  });

  it('counts only the 10 minutes of Monday in the weekday cleaning routine, with room for 50', () => {
    const tasks = [
      toWeeklyTask('Vacuum', '2026-12-14'),
      toWeeklyTask('Dust', '2026-12-15'),
      toWeeklyTask('Mop', '2026-12-16'),
      toWeeklyTask('Bathroom', '2026-12-17'),
      toWeeklyTask('Windows', '2026-12-18'),
    ];
    const cleaning = toRoutineEntry(toRoutine('Weekday cleaning routine', tasks));
    const steps = listStepsOf(toPlan([cleaning]), tasks, '2026-12-14T14:00:00.000Z');

    const overMinutes = toOverbookedMinutes(steps, {
      startsAt: Date.parse('2026-12-16T09:00:00.000Z'),
      endsAt: Date.parse('2026-12-16T10:00:00.000Z'),
      bufferMinutes: 10,
    });

    expect(toStepNames(steps)).toEqual(['Vacuum']);
    expect(toWorkSeconds(steps)).toBe(600);
    expect(overMinutes).toBe(0);
  });

  it('counts one pass over a list that repeats', () => {
    const email = toTitledView('email', ['Email'], { unit: 'tasks', count: 1 });
    const tasks = [toTask('Email Ann', 300), toTask('Email Bo', 300)];

    const steps = listStepsOf(toPlan([email], true), tasks, '2026-12-16T14:00:00.000Z');

    expect(toStepNames(steps)).toEqual(['Email Ann']);
  });

  it('counts a task that a routine and a view both hold once', () => {
    const shower = toTask('Shower', 300);
    const morning = toRoutineEntry(toRoutine('Morning routine', [shower]));

    const steps = listStepsOf(
      toPlan([morning, toTitledView('home', ['Shower'])]),
      [shower],
      '2026-12-16T14:00:00.000Z'
    );

    expect(toWorkSeconds(steps)).toBe(300);
  });
});
