import { describe, expect, it } from 'vitest';

import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { completeAt, newYorkHistory, toPlayingTitles } from '../_fixtures/routine-run/routine-run';

describe('which routine entries play', () => {
  it('plays Water plants on Mon, Wed, and Fri, and Pay rent from Dec 1 until it is complete', () => {
    const monday = '2026-12-14T12:00:00.000Z';
    const tuesday = '2026-12-15T12:00:00.000Z';
    const wednesday = '2026-12-16T12:00:00.000Z';
    const friday = '2026-12-18T12:00:00.000Z';
    const waterPlants = {
      ...toTask('Water plants', 300),
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: {
          frequency: 'weekly' as const,
          interval: 1,
          days: ['monday' as const, 'wednesday' as const, 'friday' as const],
        },
        ends: { type: 'never' as const },
      },
    };
    const payRent = {
      ...toTask('Pay rent', 300),
      due: { date: '2026-12-01', time: null, isOptional: false },
    };

    const onMonday = toPlayingTitles([waterPlants, payRent], monday);
    const movedWaterPlants = completeAt(waterPlants, monday);
    const onTuesday = toPlayingTitles([movedWaterPlants, payRent], tuesday);
    const onWednesday = toPlayingTitles([movedWaterPlants, payRent], wednesday);
    const fridayWaterPlants = completeAt(movedWaterPlants, wednesday);
    const onFriday = toPlayingTitles([fridayWaterPlants], friday);
    const onDecemberFirst = toPlayingTitles([payRent], '2026-12-01T12:00:00.000Z');
    const afterRentPaid = toPlayingTitles([completeAt(payRent, wednesday)], wednesday);

    expect(movedWaterPlants.due).toEqual({ date: '2026-12-16', time: null, isOptional: false });
    expect(onMonday).toEqual(['Water plants', 'Pay rent']);
    expect(onTuesday).toEqual(['Pay rent']);
    expect(onWednesday).toEqual(['Water plants', 'Pay rent']);
    expect(fridayWaterPlants.due).toEqual({ date: '2026-12-18', time: null, isOptional: false });
    expect(onFriday).toEqual(['Water plants']);
    expect(onDecemberFirst).toEqual(['Pay rent']);
    expect(afterRentPaid).toEqual([]);
  });

  it('passes over the archived Cleaning routine inside the Morning routine, and plays it again once it is restored', () => {
    const wednesday = '2026-12-16T12:00:00.000Z';
    const cleaning = toRoutine('Cleaning routine', [toTask('Wipe counter', 60)]);
    const archivedCleaning = { ...cleaning, isArchived: true };
    const shower = toTask('Shower', 60);
    const vitamins = toTask('Vitamins', 60);

    const archivedMorning = toRoutine('Morning routine', [shower, archivedCleaning, vitamins]);
    const restoredMorning = toRoutine('Morning routine', [shower, cleaning, vitamins]);

    const archivedRun = toRunPlan(
      { type: 'routine', routine: archivedMorning },
      newYorkHistory,
      wednesday
    ).steps;
    const restoredRun = toRunPlan(
      { type: 'routine', routine: restoredMorning },
      newYorkHistory,
      wednesday
    ).steps;

    expect(archivedRun.map(step => step.taskTitle)).toEqual(['Shower', 'Vitamins']);
    expect(restoredRun.map(step => step.taskTitle)).toEqual(['Shower', 'Wipe counter', 'Vitamins']);
  });

  it('passes over the archived Shower in the Morning and Evening routines, and plays it again once it is restored', () => {
    const shower = toTask('Shower', 60);
    const packGymBag = toTask('Pack gym bag', 60);
    const vitamins = toTask('Vitamins', 60);
    const read = toTask('Read', 60);
    const archivedShower = { ...shower, status: 'archived' as const };
    const wednesday = '2026-12-16T12:00:00.000Z';

    const archivedRun = toPlayingTitles([archivedShower, packGymBag, vitamins], wednesday);
    const archivedEveningRun = toPlayingTitles([archivedShower, read], wednesday);
    const restoredRun = toPlayingTitles([shower, packGymBag, vitamins], wednesday);

    expect(archivedRun).toEqual(['Pack gym bag', 'Vitamins']);
    expect(archivedEveningRun).toEqual(['Read']);
    expect(restoredRun).toEqual(['Shower', 'Pack gym bag', 'Vitamins']);
  });

  it('passes over a task with the Archived, Canceled, or Done status, and plays Ready and Started tasks', () => {
    const tasks = [
      { ...toTask('Sort mail', 60), status: 'archived' as const },
      { ...toTask('Shower', 60), status: 'ready' as const },
      { ...toTask('Old habit', 60), status: 'canceled' as const },
      { ...toTask('Vitamins', 60), status: 'done' as const },
      { ...toTask('Stretch', 60), status: 'started' as const },
    ];

    const titles = toPlayingTitles(tasks, '2026-12-16T12:00:00.000Z');

    expect(titles).toEqual(['Shower', 'Stretch']);
  });

  it('passes over a Done task that still has an open step', () => {
    const cleanKitchen = toTask('Clean kitchen', 600);
    const tasks = [{ ...cleanKitchen, status: 'done' as const }, toTask('Shower', 60)];

    const titles = toPlayingTitles(tasks, '2026-12-16T12:00:00.000Z');

    expect(cleanKitchen.steps.map(step => step.status)).toEqual(['ready']);
    expect(titles).toEqual(['Shower']);
  });

  it('passes over a task due tomorrow and plays a task without a due date', () => {
    const tasks = [
      { ...toTask('Stretch', 60), due: { date: '2026-12-17', time: null, isOptional: false } },
      toTask('Shower', 60),
      { ...toTask('Call mom', 60), due: { date: '2026-12-16', time: '23:00', isOptional: false } },
    ];

    const titles = toPlayingTitles(tasks, '2026-12-16T12:00:00.000Z');

    expect(titles).toEqual(['Shower', 'Call mom']);
  });

  it('starts a partly done task at its first step that has not ended', () => {
    const task = toTask('Clean kitchen', 600);
    const steps = [
      {
        id: crypto.randomUUID(),
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done' as const,
        timeSpentSeconds: 720,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: crypto.randomUUID(),
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: crypto.randomUUID(),
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];
    const routine = toRoutine('Evening routine', [{ ...task, steps }]);

    const runSteps = toRunPlan(
      { type: 'routine', routine },
      newYorkHistory,
      '2026-12-16T12:00:00.000Z'
    ).steps;

    expect(runSteps.map(step => [step.stepTitle, step.estimateSeconds])).toEqual([
      ['Counters', 300],
      ['Floor', 600],
    ]);
  });

  it('plays a one-time task that appears twice in a routine once, because the first entry completes it', () => {
    const shower = toTask('Shower', 60);

    const titles = toPlayingTitles(
      [shower, toTask('Vitamins', 60), shower],
      '2026-12-16T12:00:00.000Z'
    );

    expect(titles).toEqual(['Shower', 'Vitamins']);
  });

  it('plays the entries of a routine inside the routine in their place, and passes over a Canceled task inside it', () => {
    const kitchen = toRoutine('Kitchen routine', [
      toTask('Dishes', 600),
      { ...toTask('Fix tap', 600), status: 'canceled' as const },
    ]);
    const cleaning = toRoutine('Cleaning routine', [kitchen, toTask('Vacuum', 300)]);
    const morning = toRoutine('Morning routine', [
      toTask('Make bed', 60),
      cleaning,
      toTask('Shower', 300),
    ]);

    const runSteps = toRunPlan(
      { type: 'routine', routine: morning },
      newYorkHistory,
      '2026-12-16T12:00:00.000Z'
    ).steps;

    expect(runSteps.map(step => step.taskTitle)).toEqual([
      'Make bed',
      'Dishes',
      'Vacuum',
      'Shower',
    ]);
  });

  it('plays "Call Tokyo office" on Tuesday in New York, when it is already Wednesday in Tokyo', () => {
    const callOffice = {
      ...toTask('Call Tokyo office', 300),
      due: { date: '2026-12-23', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
    };

    const onMonday = toPlayingTitles([callOffice], '2026-12-21T14:00:00.000Z');
    const onTuesday = toPlayingTitles([callOffice], '2026-12-22T14:00:00.000Z');

    expect(onMonday).toEqual([]);
    expect(onTuesday).toEqual(['Call Tokyo office']);
  });
});
