import type { Repeat, Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { screen, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { toTask } from '../routine/routine-editor';
import { toTaskView } from '../task-view/task-view';

export const cleaningId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';

export const planPath = `/tasks/views/${cleaningId}/plan`;

export function everyWeeks(interval: number, day: 'monday' | 'wednesday' | 'friday'): Repeat {
  return {
    type: 'dueDates',
    ifMissed: 'oweAll',
    rule: { frequency: 'weekly', interval, days: [day] },
    ends: { type: 'never' },
  };
}

export function toDueTask(
  [title, minutes]: [title: string, minutes: number],
  date: string | null,
  repeat: Repeat | null = null
): Task {
  const due = date === null ? null : { date, time: null, isOptional: false };
  return { ...toTask(title, title, [minutes]), due, repeat };
}

export function createPlanClients(
  tasks: Task[],
  taskViews: TaskView[] = [toTaskView(cleaningId, 'Cleaning')]
) {
  const now = '2026-12-23T15:00:00.000Z';
  const taskApi = new TaskApiFake(tasks, now);
  const taskViewApi = new TaskViewApiFake(taskViews);
  const clients = createAppClientsFake({
    taskApi,
    taskViewApi,
    clock: new ClockClientFake(new Date(now)),
    deviceTimeZone: new DeviceTimeZoneFake('America/New_York'),
  });
  return { clients, taskApi, taskViewApi };
}

export async function readPlanLinks(): Promise<string[]> {
  const list = await screen.findByLabelText('Planned tasks');
  return within(list)
    .queryAllByRole('link')
    .map(link => String(link.props['aria-label'] ?? link.props.accessibilityLabel));
}
