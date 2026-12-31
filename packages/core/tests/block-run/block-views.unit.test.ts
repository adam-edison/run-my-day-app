import { describe, expect, it } from 'vitest';

import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  playToEnd,
  BlockPlayer,
  toLists,
  toPlan,
  toSteppedTask,
  toTitledView,
} from '../_fixtures/block-run/block-play';

const now = '2026-12-16T14:00:00.000Z';

describe('the views of a block', () => {
  it('takes one task from each of two views in turn', () => {
    const email = toTitledView('email', ['E'], { unit: 'tasks', count: 1 });
    const paperwork = toTitledView('paperwork', ['P'], { unit: 'tasks', count: 1 });
    const plan = toPlan([email, paperwork, email, paperwork, email, paperwork]);
    const tasks = ['E1', 'E2', 'E3', 'P1', 'P2', 'P3'].map(title => toTask(title, 60));

    const names = playToEnd(plan, toLists(tasks, now));

    expect(names).toEqual(['E1', 'P1', 'E2', 'P2', 'E3', 'P3']);
  });

  it('plays three views, each up to its own kind of limit, and continues where each one ended', () => {
    const deepWork = toTitledView('deepWork', ['D'], { unit: 'steps', count: 3 });
    const email = toTitledView('email', ['E'], { unit: 'tasks', count: 1 });
    const errands = toTitledView('errands', ['R'], { unit: 'minutes', count: 10 });
    const plan = toPlan([deepWork, email, errands, deepWork, email, errands]);
    const tasks = [
      toSteppedTask('D1', [300, 300, 300, 300, 300]),
      toSteppedTask('D2', [300, 300]),
      toTask('E1', 300),
      toTask('E2', 300),
      toTask('R1', 300),
      toTask('R2', 300),
      toTask('R3', 300),
    ];

    const names = playToEnd(plan, toLists(tasks, now));

    expect(names).toEqual([
      'D1 Step 1',
      'D1 Step 2',
      'D1 Step 3',
      'E1',
      'R1',
      'R2',
      'D1 Step 4',
      'D1 Step 5',
      'D2 Step 1',
      'E2',
      'R3',
    ]);
  });

  it('ends a run with 3 of its 10 minutes left when the next step needs 5, and plays that step next time', () => {
    const errands = toTitledView('errands', ['step'], { unit: 'minutes', count: 10 });
    const email = toTitledView('email', ['Email'], { unit: 'tasks', count: 1 });
    const plan = toPlan([errands, email, errands]);
    const tasks = [
      toTask('step A', 240),
      toTask('step B', 180),
      toTask('step C', 300),
      toTask('Email', 60),
    ];

    const names = playToEnd(plan, toLists(tasks, now));

    expect(names).toEqual(['step A', 'step B', 'Email', 'step C']);
  });

  it('plays a first step of 20 minutes under a limit of 10 minutes', () => {
    const errands = toTitledView('errands', ['Grocery', 'Bank'], { unit: 'minutes', count: 10 });
    const plan = toPlan([errands]);
    const tasks = [toTask('Grocery run', 1200), toTask('Bank', 60)];

    const names = playToEnd(plan, toLists(tasks, now));

    expect(names).toEqual(['Grocery run']);
  });

  it('starts "Email" after "Pack gym bag" goes past the 10 minutes of "Errands"', () => {
    const errands = toTitledView('errands', ['Pack', 'Buy'], { unit: 'minutes', count: 10 });
    const email = toTitledView('email', ['Email']);
    const tasks = [toTask('Pack gym bag', 300), toTask('Buy milk', 60), toTask('Email', 60)];
    const player = new BlockPlayer(toPlan([errands, email]), toLists(tasks, now));

    player.finishStep(14 * 60);

    expect(player.stepName).toBe('Email');
  });

  it('counts the partly done "Invoice Joe" as one of the 2 tasks', () => {
    const email = toTitledView('email', ['Invoice', 'Call', 'Book'], { unit: 'tasks', count: 2 });
    const invoice = toSteppedTask('Invoice Joe', [60, 60, 60, 60]);
    const steps = invoice.steps.map((step, index) => ({
      ...step,
      status: index < 2 ? ('done' as const) : ('ready' as const),
    }));
    const tasks = [{ ...invoice, steps }, toTask('Call bank', 60), toTask('Book flight', 60)];

    const names = playToEnd(toPlan([email]), toLists(tasks, now));

    expect(names).toEqual(['Invoice Joe Step 3', 'Invoice Joe Step 4', 'Call bank']);
  });

  it('passes over the second "Paperwork" when it has only P1', () => {
    const email = toTitledView('email', ['E'], { unit: 'tasks', count: 1 });
    const paperwork = toTitledView('paperwork', ['P'], { unit: 'tasks', count: 1 });
    const plan = toPlan([email, paperwork, email, paperwork, email]);
    const tasks = ['E1', 'E2', 'E3', 'P1'].map(title => toTask(title, 60));

    const names = playToEnd(plan, toLists(tasks, now));

    expect(names).toEqual(['E1', 'P1', 'E2', 'E3']);
  });

  it('plays "Reply to boss" once, in the view that reaches it first', () => {
    const boss = toTask('Reply to boss', 60);
    const urgent = toTitledView('urgent', ['Reply', 'Fix'], { unit: 'tasks', count: 1 });
    const email = toTitledView('email', ['Newsletter', 'Invoice', 'Reply'], {
      unit: 'tasks',
      count: 1,
    });
    const tasks = [toTask('Newsletter', 60), toTask('Invoice', 60), boss, toTask('Fix outage', 60)];

    const names = playToEnd(toPlan([email, urgent], true), toLists(tasks, now));

    expect(names).toEqual(['Newsletter', 'Reply to boss', 'Invoice', 'Fix outage']);
  });

  it('passes over a task that a limit stopped, after it is done somewhere else', () => {
    const report = toSteppedTask('Report', [60, 60, 60]);
    const deepWork = toTitledView('deepWork', ['Report', 'Slides'], { unit: 'steps', count: 1 });
    const plan = toPlan([deepWork, deepWork]);
    const player = new BlockPlayer(plan, toLists([report, toTask('Slides', 60)], now));
    player.finishStep();
    player.changeTask({ ...report, status: 'done' });

    expect(player.stepName).toBe('Slides');
  });

  it('plays "Wipe mirror", added during "Water plants", in the same run of the view', () => {
    const tidy = toTitledView('tidy', ['Water', 'Wipe']);
    const player = new BlockPlayer(toPlan([tidy]), toLists([toTask('Water plants', 60)], now));

    const before = player.stepName;
    player.addTask(toTask('Wipe mirror', 60));
    player.finishStep();

    expect([before, player.stepName]).toEqual(['Water plants', 'Wipe mirror']);
  });

  it('plays a one-time task due later, and passes over a repeating task due later', () => {
    const due = { date: '2026-12-20', time: null, isOptional: false };
    const repeat = {
      type: 'completionDate' as const,
      interval: 1,
      unit: 'days' as const,
      ends: { type: 'never' as const },
    };
    const rent = { ...toTask('Pay rent', 60), due };
    const plants = { ...toTask('Water plants', 60), due, repeat };
    const view = toTitledView('all', ['Pay', 'Water']);

    const names = playToEnd(toPlan([view]), toLists([rent, plants], now));

    expect(names).toEqual(['Pay rent']);
  });
});
