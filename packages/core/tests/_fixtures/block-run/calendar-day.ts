import { vi } from 'vitest';

import { toDayTexts } from '../../../src/announcement/announcement';
import type { BlockEntry } from '../../../src/block/block';
import type { BlockScreenLists } from '../../../src/block-screen/block-screen';
import type { CalendarEvent } from '../../../src/calendar/calendar';
import type { Routine } from '../../../src/routine/routine';
import {
  listGoingStepRuns,
  type LoggedRunEnd,
  type LoggedRunStart,
  type RoutineRunApis,
  type RunListActor,
  toRoutineRunState,
  toRunListState,
} from '../../../src/routine-run/routine-run';
import { applyStepDone, applyStepInterruption, applyStepReady } from '../../../src/sync/sync';
import type { Task } from '../../../src/task/task';
import type { TaskView } from '../../../src/task-view/task-view.domain';
import { BackgroundListener } from '../announcement/background-listener';
import { openRunActor, toRunStore } from '../routine-run/routine-run';
import { toTestView } from '../task-view/test-view';
import { emptyLists, toBlockApis, withSavedTasks } from './block-apis';
import { toMoment } from './timed-events';

type TaskApi = RoutineRunApis['taskApi'];

export class CalendarDay {
  lists: BlockScreenLists;
  readonly runStore = toRunStore();
  readonly starts: LoggedRunStart[] = [];
  readonly ends: LoggedRunEnd[] = [];
  taskListReads = 0;
  private actor: RunListActor | null = null;
  private readonly deviceTimeZone: string;

  constructor(lists: Partial<BlockScreenLists>, deviceTimeZone = 'America/New_York') {
    this.lists = { ...emptyLists, ...lists };
    this.deviceTimeZone = deviceTimeZone;
  }

  async openAt(time: string): Promise<void> {
    vi.setSystemTime(toMoment(time));
    const apis: RoutineRunApis = {
      routineApi: { getRoutine: ({ id }) => this.loadRoutine(id) },
      taskApi: this.toTaskApi(),
      blockApis: toBlockApis(
        () => this.lists,
        () => void (this.taskListReads += 1)
      ),
      dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) },
      runLogApi: {
        recordRunStart: async record => void this.starts.push(record),
        recordRunEnd: async record => void this.ends.push(record),
      },
      runStore: this.runStore,
      ids: { createId: () => crypto.randomUUID() },
    };
    this.actor = openRunActor(apis, this.deviceTimeZone);
    await this.settle();
  }

  close(): void {
    this.actor?.stop();
    this.actor = null;
  }

  async playUntil(time: string): Promise<void> {
    await vi.advanceTimersByTimeAsync(toMoment(time) - Date.now());
  }

  async send(event: Parameters<RunListActor['send']>[0]): Promise<void> {
    this.actor?.send(event);
    await this.settle();
  }

  async startRoutine(id: string): Promise<void> {
    const source = { type: 'routine', id } as const;
    await this.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
  }

  async change(lists: Partial<BlockScreenLists>): Promise<void> {
    this.lists = { ...this.lists, ...lists };
    await this.send({ type: 'itemsChanged' });
  }

  async replaceTask(task: Task): Promise<void> {
    const tasks = this.lists.tasks.map(saved => (saved.id === task.id ? task : saved));
    this.lists = { ...this.lists, tasks };
    await this.send({ type: 'itemsChanged', changedTaskId: task.id });
  }

  async changeEvents(events: CalendarEvent[]): Promise<void> {
    await this.change({ calendarRead: { ...this.lists.calendarRead, events } });
  }

  listen({ announcesFreeTime } = { announcesFreeTime: false }): BackgroundListener {
    return new BackgroundListener(this.requireActor(), announcesFreeTime);
  }

  get now(): string {
    const { phase, name, steps, currentIndex } = this.state;
    const step = steps[currentIndex];
    const isOver = phase === 'complete' || phase === 'stopped' || phase === 'idle';
    return isOver ? 'nothing runs' : `${name}: ${step?.taskTitle ?? 'nothing'}, ${phase}`;
  }

  readDayTexts({ announcesFreeTime }: { announcesFreeTime: boolean }): string[] {
    const { context } = this.requireActor().getSnapshot();
    return toDayTexts(context, { now: Date.now(), announcesFreeTime });
  }

  get state() {
    return toRoutineRunState(this.requireActor().getSnapshot());
  }

  get goingStepRuns() {
    return listGoingStepRuns(this.requireActor().getSnapshot());
  }

  get message() {
    return toRunListState(this.requireActor().getSnapshot()).message;
  }

  get waitingNames(): string[] {
    const { waitingRuns } = toRunListState(this.requireActor().getSnapshot());
    return waitingRuns.map(({ name }) => name);
  }

  get stepsAhead(): string[] {
    const { steps, currentIndex } = this.state;
    return steps.slice(currentIndex).map(({ taskTitle }) => taskTitle);
  }

  readTask(title: string): Task | undefined {
    return this.lists.tasks.find(task => task.title === title);
  }

  readStep(title: string) {
    return this.readTask(title)?.steps[0];
  }

  private requireActor(): RunListActor {
    if (this.actor === null) {
      throw new Error('The app is closed');
    }

    return this.actor;
  }

  private async settle(): Promise<void> {
    await vi.advanceTimersByTimeAsync(0);
  }

  private loadRoutine(id: string) {
    const routine = this.lists.routines.find(saved => saved.id === id);
    return Promise.resolve(
      routine === undefined
        ? { type: 'rejected' as const, rejection: 'notFound' as const }
        : { type: 'loaded' as const, routine: withSavedTasks(routine, this.lists.tasks) }
    );
  }

  private toTaskApi(): TaskApi {
    return {
      getTask: async ({ id }) => {
        const task = this.lists.tasks.find(saved => saved.id === id);
        return task === undefined
          ? { type: 'rejected', rejection: 'notFound' }
          : { type: 'loaded', task };
      },
      markStepDone: async request => {
        const task = this.changeTask(request.id, saved =>
          applyStepDone(saved, request, this.readMoment())
        );
        return { type: 'markedDone', task };
      },
      interruptStep: async request => {
        const task = this.changeTask(request.id, saved =>
          applyStepInterruption(saved, request, this.readMoment())
        );
        return { type: 'interrupted', task };
      },
      setStepReady: async request => {
        const task = this.changeTask(request.id, saved =>
          applyStepReady(saved, request, this.readMoment())
        );
        return { type: 'setReady', task };
      },
    };
  }

  private readMoment() {
    return { history: [], now: new Date().toISOString(), routines: this.lists.routines };
  }

  private changeTask(id: string, apply: (task: Task) => { type: string; task?: Task }): Task {
    const saved = this.lists.tasks.find(task => task.id === id);

    if (saved === undefined) {
      throw new Error('The task is not saved');
    }

    const changed = apply(saved).task ?? saved;
    const tasks = this.lists.tasks.map(task => (task.id === id ? changed : task));
    this.lists = { ...this.lists, tasks };
    this.actor?.send({ type: 'itemsChanged', changedTaskId: id });
    return changed;
  }
}

export function toViewOf(name: string, titleParts: string[]): TaskView {
  const conditions = titleParts.map(value => ({
    type: 'condition' as const,
    property: 'title' as const,
    operator: 'contains' as const,
    value,
  }));
  return { ...toTestView(name), filter: { type: 'group', match: 'any', conditions } };
}

export function toEntries(items: (Routine | TaskView)[]): BlockEntry[] {
  return items.map(item =>
    'entries' in item
      ? { id: crypto.randomUUID(), routineId: item.id }
      : { id: crypto.randomUUID(), taskViewId: item.id }
  );
}

export function toCalendarRead(events: CalendarEvent[]): BlockScreenLists['calendarRead'] {
  return { events, lastReadAt: null, daysAhead: 2 };
}
