import { describe, expect, it } from 'vitest';

import { toAcceptance } from '../../src/sync/accepted-save.helpers';
import { withExtraMark, withSaveMarks } from '../../src/sync/sync';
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

  it('marks a save as extra when it deletes a step before the new due date, and no save of only the title', () => {
    const task = {
      ...toTwoDeviceTask('Meditate', [toTwoDeviceStep(sitId, 'Sit')]),
      due: { date: '2026-12-18', time: null, isOptional: false },
      extraCompletions: true,
    };
    const moment = toMoment('2026-12-18T19:00:00.000Z');
    const save = { id: task.id, editEventId: null };
    const stepChanges = {
      groups: { added: [], changed: [], deletedIds: [] },
      steps: { added: [], changed: [], deletedIds: [sitId] },
    };
    const due = { date: '2026-12-19', time: null, isOptional: false };

    const onTime = withSaveMarks(task, { ...save, stepChanges }, moment);
    const early = withSaveMarks(task, { ...save, stepChanges, due }, moment);
    const renamed = withSaveMarks({ ...task, due }, { ...save, title: 'Sit still' }, moment);

    expect(onTime).toEqual({ ...save, stepChanges });
    expect(early).toEqual({ ...save, stepChanges, due, postponeChange: 1, isExtra: true });
    expect(renamed).toEqual({ ...save, title: 'Sit still' });
  });

  it('removes a refused save with the extra mark once a newer save replaces its steps', () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const steps = [{ id: sitId, title: 'Sit', estimateSeconds: 60 }];
    const request = { id, editEventId: null, steps };
    const refused = {
      id: 'a1b2c3d4-0000-4000-8000-000000000001',
      change: { type: 'updateTask' as const, request: { ...request, isExtra: true as const } },
      refusal: 'other' as const,
    };
    const accepted = {
      id: 'a1b2c3d4-0000-4000-8000-000000000002',
      change: { type: 'updateTask' as const, request },
      refusal: null,
    };

    const acceptance = toAcceptance([refused, accepted], accepted);

    expect(acceptance.removedIds).toEqual([accepted.id, refused.id]);
  });
});
