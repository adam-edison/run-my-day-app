import { vi } from 'vitest';

import type { Routine } from '../../../src/routine/routine';
import {
  createRoutineEditorMachine,
  type RoutineEditorApiInterface,
} from '../../../src/routine-editor/routine-editor';
import type { TaskApiInterface } from '../../../src/task-screen/task-screen.domain';
import type { Task } from '../../../src/task/task';
import { startOpenActor } from '../open-actor';

export function toTask(title: string, estimateSeconds: number): Task {
  const step = {
    id: crypto.randomUUID(),
    title: 'Do it',
    estimateSeconds,
    loopCount: 1,
    status: 'ready' as const,
    timeSpentSeconds: null,
  };
  return {
    id: crypto.randomUUID(),
    createdAt: '2026-12-15T06:00:00.000Z',
    title,
    status: 'ready',
    priority: 'none',
    steps: [step],
    due: null,
    repeat: null,
  };
}

export function toRoutine(name: string, tasks: Task[]): Routine {
  const entries = tasks.map(task => ({ id: crypto.randomUUID(), task }));
  return { id: crypto.randomUUID(), createdAt: '2026-12-15T06:00:00.000Z', name, entries };
}

export async function startReadyRoutineEditor({
  routine,
  tasks = [],
  saveRoutine = vi
    .fn<RoutineEditorApiInterface['saveRoutine']>()
    .mockResolvedValue({ type: 'saved', routine }),
  createTask = vi.fn<TaskApiInterface['createTask']>(),
}: {
  routine: Routine;
  tasks?: Task[];
  saveRoutine?: RoutineEditorApiInterface['saveRoutine'];
  createTask?: TaskApiInterface['createTask'];
}) {
  const routineApi = {
    getRoutine: vi.fn().mockResolvedValue({ type: 'loaded', routine }),
    saveRoutine,
  };
  const taskApi = { listTasks: vi.fn().mockResolvedValue(tasks), createTask };
  const dayAndTimeApi = { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) };
  const effects = { createKey: () => crypto.randomUUID(), clearTaskTitle: vi.fn() };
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
    request.entries.map(entry => tasks.find(task => task.id === entry.taskId)?.title ?? '')
  );
}
