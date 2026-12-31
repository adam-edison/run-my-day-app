import { describe, expect, it } from 'vitest';

import { listUnfinishedStepIds } from '../../src/block-run/block-progress.helpers';
import { hasNewWork, toEndedProgress } from '../../src/block-run/block-steps.helpers';
import {
  BlockPlayer,
  playToEnd,
  toLists,
  toPlan,
  toRoutineEntry,
  toSteppedTask,
  toTitledView,
} from '../_fixtures/block-run/block-play';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

const now = '2026-12-16T14:00:00.000Z';

const daily = {
  type: 'completionDate' as const,
  interval: 1,
  unit: 'days' as const,
  ends: { type: 'never' as const },
};

describe('the list of a block', () => {
  it('plays "Vacuum" of the routine, then the tasks of the view', () => {
    const vacuum = toTask('Vacuum', 600);
    const cleaning = toRoutine('Weekday cleaning routine', [vacuum]);
    const home = toTitledView('home', ['Wipe', 'Water'], { unit: 'minutes', count: 30 });
    const tasks = [vacuum, toTask('Wipe mirror', 300), toTask('Water plants', 300)];

    const names = playToEnd(toPlan([toRoutineEntry(cleaning), home]), toLists(tasks, now));

    expect(names).toEqual(['Vacuum', 'Wipe mirror', 'Water plants']);
  });

  it('plays the same routine twice, with its open task only once', () => {
    const shower = toTask('Shower', 60);
    const morning = toRoutineEntry(toRoutine('Morning routine', [shower]));

    const names = playToEnd(toPlan([morning, morning]), toLists([shower], now));

    expect(names).toEqual(['Shower']);
  });

  it('has nothing to play when its list is empty', () => {
    const player = new BlockPlayer(toPlan([]), toLists([toTask('Shower', 60)], now));

    expect(player.stepName).toBe('over');
  });

  it('ends a repeating list after a pass that plays nothing', () => {
    const tidy = toTitledView('tidy', ['Wipe', 'Water'], { unit: 'tasks', count: 1 });
    const tasks = [toTask('Wipe mirror', 60), toTask('Water plants', 60)];

    const names = playToEnd(toPlan([tidy], true), toLists(tasks, now));

    expect(names).toEqual(['Wipe mirror', 'Water plants']);
  });

  it('plays a task that a routine completed in no later view', () => {
    const plants = { ...toTask('Water plants', 60), repeat: daily };
    const due = { date: '2026-12-10', time: null, isOptional: false };
    const late = { ...plants, due };
    const morning = toRoutineEntry(toRoutine('Morning routine', [late]));
    const player = new BlockPlayer(
      toPlan([morning, toTitledView('home', ['Water'])]),
      toLists([late], now)
    );

    player.finishStep();
    player.changeTask(late);

    expect(player.stepName).toBe('over');
  });
});

describe('a skip in a block', () => {
  it('keeps "Reply to boss" out of a later view and a later routine', () => {
    const boss = toTask('Reply to boss', 60);
    const email = toTitledView('email', ['Reply'], { unit: 'tasks', count: 1 });
    const urgent = toTitledView('urgent', ['Reply', 'Fix'], { unit: 'tasks', count: 1 });
    const work = toRoutineEntry(toRoutine('Work routine', [boss]));
    const tasks = [boss, toTask('Fix outage', 60)];
    const player = new BlockPlayer(toPlan([email, work, urgent], true), toLists(tasks, now));

    player.skipTask();
    const afterSkip = player.stepName;
    player.finishStep();

    expect([afterSkip, player.stepName]).toEqual(['Fix outage', 'over']);
  });

  it('plays the later steps of the task after a skipped step, and then leaves the task out', () => {
    const kitchen = toSteppedTask('Clean kitchen', [60, 60]);
    const home = toTitledView('home', ['Clean']);
    const player = new BlockPlayer(toPlan([home, home]), toLists([kitchen], now));

    player.skipStep();
    const afterSkip = player.stepName;
    const { progress } = player.next;
    player.finishStep();

    expect([afterSkip, player.stepName]).toEqual(['Clean kitchen Step 2', 'over']);
    expect(listUnfinishedStepIds(progress)).toEqual([kitchen.steps[0]?.id]);
  });

  it('continues after the skipped step when a limit stopped the task', () => {
    const kitchen = toSteppedTask('Clean kitchen', [60, 60]);
    const home = toTitledView('home', ['Clean'], { unit: 'minutes', count: 1 });
    const player = new BlockPlayer(toPlan([home, home]), toLists([kitchen], now));

    player.skipStep(60);

    expect(player.stepName).toBe('Clean kitchen Step 2');
  });
});

describe('a block that ended early', () => {
  it('plays "Wipe mirror" when you add it after the list has nothing left', () => {
    const tidy = toTitledView('tidy', ['Water', 'Wipe']);
    const plan = toPlan([tidy]);
    const first = new BlockPlayer(plan, toLists([toTask('Water plants', 60)], now));
    first.finishStep();
    const ended = toEndedProgress(first.play, first.moment);
    const again = new BlockPlayer(plan, toLists(first.moment.tasks, now), ended);

    const before = hasNewWork(again.play, again.moment);
    again.addTask(toTask('Wipe mirror', 60));

    expect(before).toBe(false);
    expect(hasNewWork(again.play, again.moment)).toBe(true);
    expect(again.stepName).toBe('Wipe mirror');
  });

  it('has no new work after you skip "Vitamins" in its routine', () => {
    const shower = toTask('Shower', 60);
    const vitamins = toTask('Vitamins', 60);
    const plan = toPlan([toRoutineEntry(toRoutine('Morning routine', [shower, vitamins]))]);
    const first = new BlockPlayer(plan, toLists([shower, vitamins], now));
    first.finishStep();
    first.skipStep();
    const ended = toEndedProgress(first.play, first.moment);

    const isStarting = hasNewWork({ plan, progress: ended }, first.moment);

    expect(first.stepName).toBe('over');
    expect(isStarting).toBe(false);
  });

  it('has no new work when a late repeating task is still overdue after you complete it', () => {
    const due = { date: '2026-12-10', time: null, isOptional: false };
    const plants = { ...toTask('Water plants', 60), repeat: daily, due };
    const plan = toPlan([toRoutineEntry(toRoutine('Morning routine', [plants]))]);
    const first = new BlockPlayer(plan, toLists([plants], now));
    first.finishStep();
    first.changeTask({ ...plants, due: { ...due, date: '2026-12-11' } });
    const ended = toEndedProgress(first.play, first.moment);

    const isStarting = hasNewWork({ plan, progress: ended }, first.moment);

    expect(isStarting).toBe(false);
  });
});
