import { randomUUID } from 'node:crypto';

import { screen, type userEvent, within } from '@testing-library/react-native';
import type { Routine, RoutineView } from '@run-my-day/core/routine';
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

export function toRoutine(
  id: string,
  name: string,
  contents: (Task | Routine | RoutineView)[]
): Routine {
  const entries = contents.map(content => {
    const entryId = randomUUID();

    if ('title' in content) {
      return { id: entryId, task: content };
    }

    return 'filter' in content ? { id: entryId, view: content } : { id: entryId, routine: content };
  });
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
  {
    views = [],
    ...fakes
  }: Parameters<typeof createAppClientsFake>[0] & { views?: RoutineView[] } = {}
) {
  const taskApi = new TaskApiFake(tasks);
  const routineApi = new RoutineApiFake(routines, taskApi, views);
  const clients = createAppClientsFake({ ...fakes, taskApi, routineApi });
  return { clients, taskApi, routineApi };
}

export function toSavedEntryIds(routineApi: RoutineApiFake): string[] | undefined {
  const savedId = routineApi.savedRequests.at(-1)?.id;
  const routine = routineApi.savedRoutines.find(({ id }) => id === savedId);
  return routine?.entries.map(entry => {
    if ('task' in entry) {
      return entry.task.id;
    }

    return 'view' in entry ? entry.view.id : entry.routine.id;
  });
}

export async function openAddPicker(user: ReturnType<typeof userEvent.setup>) {
  await user.press(await screen.findByRole('button', { name: /^Add a task, routine, or view/ }));
  return screen.getByLabelText('Task, routine, or view');
}

export function getAddOpener() {
  return screen.getByRole('button', { name: /^Add a task, routine, or view/ });
}

export function readEntryNames(): string[] {
  const entries = within(screen.getByLabelText('In this routine'));
  return entries.getAllByLabelText(/^Move /).map(handle => handle.props['aria-label'].slice(5));
}

export async function removeEntry(user: ReturnType<typeof userEvent.setup>, name: string) {
  await chooseInEditorMenu(user, 'Select');
  await user.press(screen.getByRole('checkbox', { name: `Select ${name}` }));
  await user.press(screen.getByRole('button', { name: 'Remove from routine' }));
  await user.press(screen.getByRole('button', { name: 'Done' }));
}
