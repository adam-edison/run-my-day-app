import { describe, expect, it } from 'vitest';

import { withExtraMark } from '../../src/sync/sync';
import type { CompleteTaskRequest } from '../../src/task/task';
import { saveOnServer, toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';
import { toMoment } from '../_fixtures/task/device-moment';

const sitId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';

describe('extra completions with two devices', () => {
  it('keeps the setting that one device turned on and the title from the other device', () => {
    const task = toTwoDeviceTask('Meditate', [toTwoDeviceStep(sitId, 'Sit')]);

    const turnedOn = saveOnServer(task, { extraCompletions: true });
    const both = saveOnServer(turnedOn, { title: 'Meditate in silence' });

    expect(both).toMatchObject({ title: 'Meditate in silence', extraCompletions: true });
  });

  it('marks a completion as extra only before the due date of a task with the setting on', () => {
    const task = {
      ...toTwoDeviceTask('Meditate', [toTwoDeviceStep(sitId, 'Sit')]),
      due: { date: '2026-12-19', time: null, isOptional: false },
      extraCompletions: true,
    };
    const request: CompleteTaskRequest = { id: task.id };
    const dayBefore = toMoment('2026-12-18T19:00:00.000Z');
    const dueDate = toMoment('2026-12-19T19:00:00.000Z');

    const early = withExtraMark(task, request, dayBefore);
    const onTime = withExtraMark(task, request, dueDate);
    const turnedOff = withExtraMark({ ...task, extraCompletions: false }, request, dayBefore);

    expect(early).toEqual({ id: task.id, isExtra: true });
    expect(onTime).toEqual({ id: task.id });
    expect(turnedOff).toEqual({ id: task.id });
  });
});
