import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import { applyStepDone } from '@run-my-day/core/sync';
import type { MarkStepDoneRequest } from '@run-my-day/core/task';
import type { MarkStepDoneResult } from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

const history: DayAndTimeHistory = [
  {
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    dayStartsAt: '04:00',
    timeZoneMode: 'fixed',
    timeZone: 'America/New_York',
    firstDayOfWeek: 'monday',
  },
];

export class RunTaskApiFake extends TaskApiFake {
  override async markStepDone(request: MarkStepDoneRequest): Promise<MarkStepDoneResult> {
    const task = this.savedTasks.find(savedTask => savedTask.id === request.id);

    if (request.run === undefined || task === undefined) {
      return super.markStepDone(request);
    }

    this.stepDoneRequests.push(request);
    const now = new Date().toISOString();
    const result = applyStepDone(task, request, { history, now, routines: [] });

    if (result.type === 'rejected') {
      return result;
    }

    Object.assign(task, result.task);
    return { type: 'markedDone', task: { ...task } };
  }
}
