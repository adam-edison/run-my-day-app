import { vi } from 'vitest';
import { createActor } from 'xstate';

import type {
  DayAndTimeHistory,
  DayAndTimeVersion,
} from '../../../src/day-and-time/day-and-time.domain';
import type { Routine } from '../../../src/routine/routine';
import {
  createRunListMachine,
  type BackgroundTask,
  type EventMemory,
  type RoutineRunApis,
  type RunEndRecord,
  type RunLogApiInterface,
  type RunStartRecord,
  type RunStoreInterface,
  type SavedRun,
  toRoutineRunState,
  toRunEndText,
} from '../../../src/routine-run/routine-run';
import { toRunPlan } from '../../../src/routine-run/run-plan.helpers';
import type { DeviceRuns } from '../../../src/running-device/running-device';
import {
  markStepDone,
  restartCompletedTask,
  type Task,
  toStatusAfterSteps,
} from '../../../src/task/task';
import { toBlockApis } from '../block-run/block-apis';
import { toRoutine, toTask } from '../routine-editor/ready-routine-editor';

type MarkStepDone = RoutineRunApis['taskApi']['markStepDone'];

const RUN_ID = '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d';

export const newYorkHistory: DayAndTimeHistory = [
  {
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    timeZoneMode: 'fixed',
    dayStartsAt: '04:00',
    timeZone: 'America/New_York',
    firstDayOfWeek: 'monday',
  },
];

export function toPlayingTitles(tasks: Task[], now: string): string[] {
  const routine = toRoutine('Morning routine', tasks);
  const steps = toRunPlan({ type: 'routine', routine }, newYorkHistory, now).steps;
  return steps.map(step => step.taskTitle);
}

export function completeAt(task: Task, now: string): Task {
  const [step] = task.steps;
  const steps = markStepDone(task.steps, task.groups, {
    stepId: step?.id ?? '',
    timeSpentSeconds: 60,
  });
  const status = toStatusAfterSteps(steps, task.status);
  const completed = { ...task, steps, status };
  return restartCompletedTask({ before: task, completed }, { history: newYorkHistory, now });
}

export function startRun(
  tasks: Task[],
  markStepDoneRequest: MarkStepDone,
  runLogApi: RunLogApiInterface = toRunLogApi()
) {
  const routine = toRoutine('Morning routine', tasks);
  const getRoutine = vi.fn().mockResolvedValue({ type: 'loaded', routine });
  return startRunOf(routine, { getRoutine, markStepDone: markStepDoneRequest, runLogApi });
}

export function startStoppableRun(tasks: Task[]) {
  const routine = toRoutine('Morning routine', tasks);
  const getRoutine = vi.fn().mockResolvedValue({ type: 'loaded', routine });
  const [task = toTask('Shower', 60)] = tasks;
  const markStepDone = toMarkedDone(task);
  const runLogApi = toRunLogApi();
  const actor = startRunOf(routine, { getRoutine, markStepDone, runLogApi });
  return { actor, markStepDone, runLogApi };
}

export function toHeldAnswer() {
  const held = { answer: () => {} };
  const promise = new Promise<void>(resolve => {
    held.answer = resolve;
  });
  return { promise, answer: () => held.answer() };
}

export function toRunLogApi() {
  return {
    recordRunStart: vi.fn<(record: RunStartRecord) => Promise<void>>().mockResolvedValue(),
    recordRunEnd: vi.fn<(record: RunEndRecord) => Promise<void>>().mockResolvedValue(),
  };
}

export function startRunWithSettings(tasks: Task[], versions: DayAndTimeVersion[]) {
  const routine = toRoutine('Morning routine', tasks);
  const getRoutine = vi.fn().mockResolvedValue({ type: 'loaded', routine });
  const apis = toApis({ getRoutine, markStepDone: vi.fn() });
  const listDayAndTimeHistory = vi.fn().mockResolvedValue(versions);
  return startRunWith(routine, { ...apis, dayAndTimeApi: { listDayAndTimeHistory } });
}

export function startMissingRun() {
  const routine = toRoutine('Morning routine', []);
  const getRoutine = vi.fn().mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
  return startRunOf(routine, { getRoutine, markStepDone: vi.fn(), runLogApi: toRunLogApi() });
}

export function toSentTimes(markStepDoneRequest: MarkStepDone): number[] {
  const calls = vi.mocked(markStepDoneRequest).mock.calls;
  return calls.map(([request]) => request.timeSpentSeconds ?? 0);
}

export function toMarkedDone(task: Task) {
  return vi.fn<MarkStepDone>().mockResolvedValue({ type: 'markedDone', task });
}

interface RunFakes {
  getRoutine: RoutineRunApis['routineApi']['getRoutine'];
  markStepDone: MarkStepDone;
  runLogApi?: RunLogApiInterface;
}

export function waitingForDone(task: Task): Task {
  return {
    ...task,
    steps: task.steps.map(step => ({ ...step, waitForDone: true, groupId: null })),
  };
}

export function startRunOf(routine: Routine, fakes: RunFakes) {
  return startRunWith(routine, toApis(fakes));
}

export function toRunStore() {
  const kept: { runs: SavedRun[]; background: BackgroundTask[]; eventMemory: EventMemory } = {
    runs: [],
    background: [],
    eventMemory: { blocks: [], toldEventIds: [] },
  };
  return {
    readRuns: vi.fn<RunStoreInterface['readRuns']>(async () => toKeptRuns(kept)),
    readNewestRuns: vi.fn<RunStoreInterface['readNewestRuns']>(async () => toKeptRuns(kept)),
    takeRuns: vi.fn<RunStoreInterface['takeRuns']>().mockResolvedValue(),
    saveRun: vi.fn<RunStoreInterface['saveRun']>(run => {
      const others = kept.runs.filter(({ runId }) => runId !== run.runId);
      kept.runs = [...others, run];
      return Promise.resolve();
    }),
    removeRun: vi.fn<RunStoreInterface['removeRun']>(removedId => {
      kept.runs = kept.runs.filter(({ runId }) => runId !== removedId);
      return Promise.resolve();
    }),
    saveBackgroundTasks: vi.fn<RunStoreInterface['saveBackgroundTasks']>(tasks => {
      kept.background = tasks;
      return Promise.resolve();
    }),
    saveEventMemory: vi.fn<RunStoreInterface['saveEventMemory']>(memory => {
      kept.eventMemory = memory;
      return Promise.resolve();
    }),
  };
}

export function startKeptRun(tasks: Task[], runStore: RunStoreInterface) {
  const routine = toRoutine('Morning routine', tasks);
  return startKeptRunOf(routine, runStore);
}

export function startKeptRunOf(routine: Routine, runStore: RunStoreInterface) {
  const getRoutine = vi.fn().mockResolvedValue({ type: 'loaded', routine });
  const task = toTask('Shower', 60);
  const runLogApi = toRunLogApi();
  const markStepDone = toMarkedDone(task);
  const apis = { ...toApis({ getRoutine, markStepDone, runLogApi }), runStore };
  return { actor: startRunWith(routine, apis), runLogApi };
}

export function reopenKeptRun(runStore: RunStoreInterface) {
  const runLogApi = toRunLogApi();
  const task = toTask('Shower', 60);
  const markStepDone = toMarkedDone(task);
  const apis = toApis({ getRoutine: vi.fn(), markStepDone, runLogApi });
  return { actor: openRunActor({ ...apis, runStore }), runLogApi, markStepDone };
}

export function readEndText(actor: ReturnType<typeof startRun>): string {
  const state = toRoutineRunState(actor.getSnapshot());
  return toRunEndText(state, Date.now());
}

export function openRunActor(apis: RoutineRunApis, deviceTimeZone = 'America/New_York') {
  const machine = createRunListMachine(apis, { now: () => new Date() });
  const actor = createActor(machine, { input: { deviceTimeZone } });
  actor.start();
  actor.send({ type: 'opened' });
  return actor;
}

export function toApis({ runLogApi = toRunLogApi(), ...requests }: RunFakes): RoutineRunApis {
  const { getRoutine, markStepDone } = requests;
  return {
    routineApi: { getRoutine },
    taskApi: { getTask: vi.fn(), markStepDone, interruptStep: vi.fn(), setStepReady: vi.fn() },
    blockApis: toBlockApis(),
    dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) },
    runLogApi,
    runStore: toRunStore(),
    ids: { createId: () => crypto.randomUUID() },
  };
}

function startRunWith(routine: Routine, apis: RoutineRunApis) {
  const actor = openRunActor(apis);
  actor.send({ type: 'runRequested', source: { type: 'routine', id: routine.id }, runId: RUN_ID });
  return actor;
}

function toKeptRuns(kept: Omit<DeviceRuns, 'elsewhere'>): DeviceRuns {
  return { ...kept, elsewhere: null };
}
