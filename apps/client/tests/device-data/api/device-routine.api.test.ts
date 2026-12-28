import type { Task } from '@run-my-day/core/task';
import { describe, expect, it } from 'vitest';

import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { openDeviceRoutine, toDeviceStep } from '../../_fixtures/device-data/device-routine';

const { signal } = new AbortController();
const morningId = '3c9b8d4f-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

describe('tasks of a routine on the device', () => {
  it('moves an optional repeating task to its next date with fresh steps once the day ends, and leaves the saved task as it was', async () => {
    const stretch: Task = {
      ...toDeviceTask('stretch', 'Stretch'),
      status: 'started',
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        ifMissed: 'oweAll',
        ends: { type: 'never' },
      },
      steps: [
        toDeviceStep('Neck', 'done'),
        toDeviceStep('Back', 'ready'),
        toDeviceStep('Legs', 'ready'),
      ],
    };
    const { routineApi, store, clock } = await openDeviceRoutine(
      morningId,
      stretch,
      '2026-12-15T08:59:00.000Z'
    );

    const beforeDayEnd = await routineApi.getRoutine({ id: morningId }, signal);
    clock.moment = '2026-12-15T09:01:00.000Z';
    const afterDayEnd = await routineApi.getRoutine({ id: morningId }, signal);

    expect(beforeDayEnd).toMatchObject({
      routine: { entries: [{ task: { due: { date: '2026-12-14' }, status: 'started' } }] },
    });
    expect(afterDayEnd).toMatchObject({
      routine: {
        entries: [
          {
            task: {
              due: { date: '2026-12-16', time: null, isOptional: true },
              status: 'ready',
              steps: [{ status: 'ready' }, { status: 'ready' }, { status: 'ready' }],
            },
          },
        ],
      },
    });
    expect(store.readTasks()).toEqual([stretch]);
  });

  it('moves an optional one-time task to today and keeps its time, status, and done step', async () => {
    const call: Task = {
      ...toDeviceTask('call', 'Call the bank'),
      status: 'started',
      due: { date: '2026-12-14', time: '18:00', isOptional: true },
      steps: [toDeviceStep('Find the number', 'done'), toDeviceStep('Call', 'ready')],
    };

    const { routineApi } = await openDeviceRoutine(morningId, call, '2026-12-15T15:00:00.000Z');
    const [routine] = await routineApi.listRoutines(signal);

    expect(routine?.entries[0]).toMatchObject({
      task: {
        due: { date: '2026-12-15', time: '18:00', isOptional: true },
        status: 'started',
        steps: [{ status: 'done' }, { status: 'ready' }],
      },
    });
  });

  it('cancels an optional task whose last specific date passed', async () => {
    const lecture: Task = {
      ...toDeviceTask('lecture', 'Watch the lecture'),
      due: { date: '2026-12-11', time: null, isOptional: true },
      repeat: { type: 'specificDates', dates: ['2026-12-11', '2026-12-14'] },
    };

    const { routineApi } = await openDeviceRoutine(morningId, lecture, '2026-12-15T15:00:00.000Z');
    const [routine] = await routineApi.listRoutines(signal);

    expect(routine?.entries[0]).toMatchObject({
      task: { status: 'canceled', due: { date: '2026-12-14' } },
    });
  });

  it('keeps the passed due date of a task that is not optional', async () => {
    const rent: Task = {
      ...toDeviceTask('rent', 'Pay rent'),
      due: { date: '2026-12-14', time: null, isOptional: false },
    };

    const { routineApi } = await openDeviceRoutine(morningId, rent, '2026-12-15T15:00:00.000Z');
    const [routine] = await routineApi.listRoutines(signal);

    expect(routine?.entries[0]).toMatchObject({
      task: { status: 'ready', due: { date: '2026-12-14' } },
    });
  });

  it('gives the new date in the answer to a rename of the routine', async () => {
    const stretch: Task = {
      ...toDeviceTask('stretch', 'Stretch'),
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        ifMissed: 'oweAll',
        ends: { type: 'never' },
      },
    };
    const { routineApi } = await openDeviceRoutine(morningId, stretch, '2026-12-15T15:00:00.000Z');

    const request = { id: morningId, name: 'Weekday routine' };
    const saved = await routineApi.saveRoutine(request, signal);

    expect(saved).toMatchObject({
      type: 'saved',
      routine: { name: 'Weekday routine', entries: [{ task: { due: { date: '2026-12-16' } } }] },
    });
  });
});
