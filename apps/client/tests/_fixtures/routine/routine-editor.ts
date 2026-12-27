import { randomUUID } from 'node:crypto';

import { screen, type userEvent, within } from '@testing-library/react-native';
import type { Routine } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { chooseInEditorMenu } from '../form/editor-menu';

export function toTask(id: string, title: string, stepMinutes: number[]): Task {
  const steps = stepMinutes.map((minutes, index) => ({
    id: `${id}-step-${index}`,
    title: `Step ${index + 1}`,
    estimateSeconds: minutes * 60,
    loopCount: 1,
    waitForDone: false,
    groupId: null,
    status: 'ready' as const,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  }));
  return {
    id,
    createdAt: '2026-12-10T09:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    title,
    status: 'ready',
    priority: 'none',
    notes: '',
    groups: [],
    steps,
    due: null,
    repeat: null,
  };
}

export function toRoutine(id: string, name: string, contents: (Task | Routine)[]): Routine {
  const entries = contents.map(content =>
    'title' in content
      ? { id: randomUUID(), task: content }
      : { id: randomUUID(), routine: content }
  );
  return {
    id,
    createdAt: '2026-12-10T10:00:00.000Z',
    name,
    isArchived: false,
    lastRunAt: null,
    entries,
  };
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

export function toSavedEntryIds(routineApi: RoutineApiFake): string[] | undefined {
  const savedId = routineApi.savedRequests.at(-1)?.id;
  const routine = routineApi.savedRoutines.find(({ id }) => id === savedId);
  return routine?.entries.map(entry => ('task' in entry ? entry.task.id : entry.routine.id));
}

export async function openAddPicker(user: ReturnType<typeof userEvent.setup>) {
  await user.press(await screen.findByRole('button', { name: /^Add a task or routine/ }));
  return screen.getByLabelText('Task or routine');
}

export function getAddOpener() {
  return screen.getByRole('button', { name: /^Add a task or routine/ });
}

export function readEntryNames(): string[] {
  const entries = within(screen.getByLabelText('Tasks and routines in this routine'));
  return entries.getAllByLabelText(/^Move /).map(handle => handle.props['aria-label'].slice(5));
}

export async function removeEntry(user: ReturnType<typeof userEvent.setup>, name: string) {
  await chooseInEditorMenu(user, 'Select');
  await user.press(screen.getByRole('checkbox', { name: `Select ${name}` }));
  await user.press(screen.getByRole('button', { name: 'Remove from routine' }));
  await user.press(screen.getByRole('button', { name: 'Done' }));
}
