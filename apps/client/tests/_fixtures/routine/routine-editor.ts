import type { Routine } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../app-clients.fake';

export function toTask(id: string, title: string, stepMinutes: number[]): Task {
  const steps = stepMinutes.map((minutes, index) => ({
    id: `${id}-step-${index}`,
    title: `Step ${index + 1}`,
    estimateSeconds: minutes * 60,
    loopCount: 1,
    status: 'ready' as const,
    timeSpentSeconds: null,
  }));
  return {
    id,
    createdAt: '2026-12-10T09:00:00.000Z',
    title,
    status: 'ready',
    priority: 'none',
    steps,
    due: null,
    repeat: null,
  };
}

export function toRoutine(id: string, name: string, tasks: Task[]): Routine {
  const entries = tasks.map((task, index) => ({ id: `${id}-entry-${index}`, task }));
  return { id, createdAt: '2026-12-10T10:00:00.000Z', name, entries };
}

export function createRoutineClients(
  routines: Routine[],
  tasks: Task[],
  fakes: Parameters<typeof createAppClientsFake>[0] = {}
) {
  const taskApi = new TaskApiFake(tasks);
  const routineApi = new RoutineApiFake(routines, taskApi);
  const clients = createAppClientsFake({ ...fakes, taskApi, routineApi });
  return { clients, taskApi, routineApi };
}

export function toSavedTaskIds(routineApi: RoutineApiFake): string[] | undefined {
  return routineApi.savedRequests.at(-1)?.entries.map(entry => entry.taskId);
}
