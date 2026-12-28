import { describe, expect, it } from 'vitest';

import {
  isStepFitting,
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

describe('the room of a block', () => {
  it('does not start "Stretch" at 07:17, because 07:27 is after 07:25', () => {
    const stops = {
      blockEndsAt: Date.parse('2026-12-16T07:30:00.000Z'),
      bufferMinutes: 5,
      nextBlockStartsAt: null,
    };

    const isFitting = isStepFitting(
      { estimateSeconds: 600 },
      stops,
      Date.parse('2026-12-16T07:17:00.000Z')
    );

    expect(isFitting).toBe(false);
  });

  it('resumes "Draft" at 09:10 with 18 of its 30 minutes left, because 09:28 is before 09:30', () => {
    const stops = {
      blockEndsAt: Date.parse('2026-12-16T09:30:00.000Z'),
      bufferMinutes: 0,
      nextBlockStartsAt: null,
    };
    const draft = { estimateSeconds: 1800, elapsedSeconds: 720 };

    const isFitting = isStepFitting(draft, stops, Date.parse('2026-12-16T09:10:00.000Z'));

    expect(isFitting).toBe(true);
  });

  it('does not start "Load washer" of your own run 5 minutes before the next block', () => {
    const stops = {
      blockEndsAt: null,
      bufferMinutes: 0,
      nextBlockStartsAt: Date.parse('2026-12-16T07:00:00.000Z'),
    };

    const isFitting = isStepFitting(
      { estimateSeconds: 480 },
      stops,
      Date.parse('2026-12-16T06:55:00.000Z')
    );

    expect(isFitting).toBe(false);
  });

  it('starts a step that ends exactly at the next stop', () => {
    const stops = {
      blockEndsAt: Date.parse('2026-12-16T07:30:00.000Z'),
      bufferMinutes: 0,
      nextBlockStartsAt: null,
    };

    const isFitting = isStepFitting(
      { estimateSeconds: 600 },
      stops,
      Date.parse('2026-12-16T07:20:00.000Z')
    );

    expect(isFitting).toBe(true);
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
