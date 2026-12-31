import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listGoingStepRuns, toRunStartedEvent } from '../../src/routine-run/routine-run';
import { readHistory } from '../_fixtures/history-screen/played-history';
import { playUntil, toStepTask } from '../_fixtures/routine-run/background-run';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T09:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run in History that goes on another device', () => {
  it('says In progress, and opens on the laptop to the step that the phone completed', async () => {
    const chores = toStepTask('Chores', [
      ['Sweep', 5],
      ['Mop', 10],
    ]);
    const { phone, laptop } = openPhoneAndLaptop({ Housework: [chores] });
    phone.start('Housework');
    await playUntil('09:06');
    const goingStepRuns = listGoingStepRuns(laptop.actor.getSnapshot());
    const [going] = goingStepRuns;
    const started = toRunStartedEvent({
      runId: going!.changes.runId,
      routineId: 'Housework',
      routineName: 'Housework',
      startedAt: '2026-12-16T09:00:00.000Z',
    });

    const rows = readHistory({
      events: [{ ...started, id: 'started' }],
      tasks: [chores],
      goingStepRuns,
      pressed: ['Housework', 'Chores'],
    });

    expect(rows).toEqual(['09:00 Housework: In progress', '  Chores: 5 min', '    Sweep: 5 min']);
    phone.actor.stop();
    laptop.actor.stop();
  });
});
