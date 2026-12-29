import { vi } from 'vitest';

import {
  type Routine,
  type RoutineView,
  type SavedRoutine,
  toRoutineUpdate,
} from '../../../src/routine/routine';
import {
  createRoutineEditorMachine,
  type RoutineEditorApiInterface,
} from '../../../src/routine-editor/routine-editor';
import type { TaskEditorApiInterface } from '../../../src/task-editor/task-editor-api.domain';
import type { TaskApiInterface } from '../../../src/task-screen/task-screen.domain';
import type { Task } from '../../../src/task/task';
import { startOpenActor } from '../open-actor';

export function toTask(title: string, estimateSeconds: number): Task {
  const step = {
    id: crypto.randomUUID(),
    title: 'Do it',
    estimateSeconds,
    loopCount: 1,
    waitForDone: false,
    groupId: null,
    status: 'ready' as const,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  };
  return {
    id: crypto.randomUUID(),
    createdAt: '2026-12-15T06:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    title,
    status: 'ready',
    priority: 'none',
    notes: '',
    groups: [],
    steps: [step],
    due: null,
    repeat: null,
  };
}

export function toRoutine(name: string, contents: (Task | Routine | RoutineView)[]): Routine {
  const entries = contents.map(content => {
    const id = crypto.randomUUID();

    if ('title' in content) {
      return { id, task: content };
    }

    return 'filter' in content ? { id, view: content } : { id, routine: content };
  });
  const createdAt = '2026-12-15T06:00:00.000Z';
  return { id: crypto.randomUUID(), createdAt, name, isArchived: false, lastRunAt: null, entries };
}

export function toEntryNames(
  entries: ({ task: Task } | { routine: Routine } | { view: RoutineView })[]
): string[] {
  return entries.map(entry => {
    if ('view' in entry) {
      return entry.view.name;
    }

    return 'task' in entry ? entry.task.title : entry.routine.name;
  });
}

export async function startReadyRoutineEditor({
  routine,
  tasks = [],
  routines = [routine],
  views,
  saveRoutine = vi
    .fn<RoutineEditorApiInterface['saveRoutine']>()
    .mockResolvedValue({ type: 'saved', routine }),
  createTask = vi.fn<TaskApiInterface['createTask']>(),
  saveTask = vi.fn<TaskEditorApiInterface['saveTask']>(),
  restoreProgress = vi.fn<TaskEditorApiInterface['restoreProgress']>(),
  archiveRoutine = vi
    .fn<RoutineEditorApiInterface['archiveRoutine']>()
    .mockResolvedValue({ type: 'saved', routine: { ...routine, isArchived: true } }),
  restoreRoutine = vi
    .fn<RoutineEditorApiInterface['restoreRoutine']>()
    .mockResolvedValue({ type: 'saved', routine: { ...routine, isArchived: false } }),
  now = '2026-12-16T15:00:00.000Z',
}: {
  routine: Routine;
  tasks?: Task[];
  routines?: Routine[];
  views?: RoutineView[];
  saveRoutine?: RoutineEditorApiInterface['saveRoutine'];
  createTask?: TaskApiInterface['createTask'];
  saveTask?: TaskEditorApiInterface['saveTask'];
  restoreProgress?: TaskEditorApiInterface['restoreProgress'];
  archiveRoutine?: RoutineEditorApiInterface['archiveRoutine'];
  restoreRoutine?: RoutineEditorApiInterface['restoreRoutine'];
  now?: string;
}) {
  const routineApi = {
    listRoutines: vi.fn().mockResolvedValue(routines),
    listRoutineViews: vi.fn().mockResolvedValue(toLoadedViews(views)),
    getRoutine: vi.fn().mockResolvedValue({ type: 'loaded', routine }),
    saveRoutine,
    archiveRoutine,
    restoreRoutine,
  };
  const taskApi = {
    listTasks: vi.fn().mockResolvedValue(tasks),
    createTask,
    saveTask,
    restoreProgress,
  };
  const dayAndTimeApi = { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) };
  const effects = {
    createKey: () => crypto.randomUUID(),
    clearTaskTitle: vi.fn(),
    readNow: () => now,
    readDeviceTimeZone: () => 'UTC',
  };
  const machine = createRoutineEditorMachine({ routineApi, taskApi, dayAndTimeApi }, effects, {
    id: routine.id,
  });
  const actor = await startOpenActor(machine);
  return { actor, routineApi, taskApi, effects };
}

export function toSavedTaskTitles(
  saveRoutine: RoutineEditorApiInterface['saveRoutine'],
  tasks: Task[],
  routine: Routine
): string[][] {
  const tasksById = new Map(tasks.map(task => [task.id, task] as const));
  const entries = routine.entries.flatMap(entry =>
    'task' in entry ? [{ id: entry.id, taskId: entry.task.id }] : []
  );
  const saves: SavedRoutine[] = [{ ...routine, entries }];

  for (const [request] of vi.mocked(saveRoutine).mock.calls) {
    const before = saves.at(-1)!;
    const result = toRoutineUpdate(request, {
      tasksById,
      routinesById: new Map([[routine.id, before]]),
      viewsById: new Map(),
    });

    if (result.type === 'refused') {
      throw new Error(`The routine save was refused: ${result.refusal.rejection}`);
    }

    const saved = result.update.entries.map(entry => ({ id: crypto.randomUUID(), ...entry }));
    saves.push({ ...before, name: result.update.name, entries: saved as SavedRoutine['entries'] });
  }

  return saves
    .slice(1)
    .map(save =>
      save.entries.map(entry =>
        'taskId' in entry ? (tasksById.get(entry.taskId)?.title ?? '') : ''
      )
    );
}

function toLoadedViews(views: RoutineView[] = []): RoutineView[] {
  return views;
}
