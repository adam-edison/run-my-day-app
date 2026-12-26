import { vi } from 'vitest';

import type { Routine } from '../../../src/routine/routine';
import {
  createRoutineEditorMachine,
  type RoutineEditorApiInterface,
} from '../../../src/routine-editor/routine-editor';
import type { TaskEditorApiInterface } from '../../../src/task-editor/task-editor.domain';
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

export function toRoutine(name: string, contents: (Task | Routine)[]): Routine {
  const entries = contents.map(content =>
    'title' in content
      ? { id: crypto.randomUUID(), task: content }
      : { id: crypto.randomUUID(), routine: content }
  );
  const createdAt = '2026-12-15T06:00:00.000Z';
  return { id: crypto.randomUUID(), createdAt, name, isArchived: false, lastRunAt: null, entries };
}

export function toEntryNames(entries: ({ task: Task } | { routine: Routine })[]): string[] {
  return entries.map(entry => ('task' in entry ? entry.task.title : entry.routine.name));
}

export async function startReadyRoutineEditor({
  routine,
  tasks = [],
  routines = [routine],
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
  tasks: Task[]
): string[][] {
  const calls = vi.mocked(saveRoutine).mock.calls;
  return calls.map(([request]) =>
    request.entries.map(entry =>
      'taskId' in entry ? (tasks.find(task => task.id === entry.taskId)?.title ?? '') : ''
    )
  );
}
