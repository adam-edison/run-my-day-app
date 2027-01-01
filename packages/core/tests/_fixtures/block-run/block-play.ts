import type {
  BlockLists,
  BlockPlan,
  BlockPlay,
  BlockProgress,
  NextStep,
  PlannedEntry,
  PlannedView,
} from '../../../src/block-run/block-plan.domain';
import {
  firstBlockProgress,
  toProgressAfterStep,
  toProgressAfterTaskSkip,
  toProgressAfterViewStop,
} from '../../../src/block-run/block-progress.helpers';
import { listStepsAhead, toNextStep } from '../../../src/block-run/block-steps.helpers';
import { toListsAfterStop } from '../../../src/block-run/block-task-lists.helpers';
import { toBlockMoment } from '../../../src/block-run/view-entry.helpers';
import type { Routine } from '../../../src/routine/routine';
import type { RunStep } from '../../../src/routine-run/routine-run';
import {
  isStoppedByView,
  toExpectedSeconds,
  toSecondsNeeded,
} from '../../../src/routine-run/run-time.helpers';
import type { Task } from '../../../src/task/task';
import { toTask } from '../routine-editor/ready-routine-editor';
import { newYorkHistory } from '../routine-run/routine-run';

export function toTitledView(
  viewKey: string,
  titleParts: string[],
  limit: PlannedView['limit'] = null
): PlannedEntry {
  const conditions = titleParts.map(value => ({
    type: 'condition' as const,
    property: 'title' as const,
    operator: 'contains' as const,
    value,
  }));
  const filter = { type: 'group' as const, match: 'any' as const, conditions };
  return { id: crypto.randomUUID(), viewKey, query: { filter, sorts: [] }, limit, routines: [] };
}

export function toRoutineEntry(routine: Routine): PlannedEntry {
  return { id: crypto.randomUUID(), routine, routines: [] };
}

export function toPlan(entries: PlannedEntry[], isRepeating = false): BlockPlan {
  return { isRepeating, entries };
}

export function toLists(tasks: Task[], now: string): BlockLists {
  const members = { taskIds: [], views: [] };
  const skippedTasks = new Map();
  return { tasks, members, skippedTasks, labels: [], history: newYorkHistory, now };
}

export function toSteppedTask(title: string, estimates: number[]): Task {
  const task = toTask(title, 60);
  const [step] = task.steps;
  const steps = estimates.map((estimateSeconds, index) => ({
    ...step!,
    id: crypto.randomUUID(),
    title: `Step ${index + 1}`,
    estimateSeconds,
  }));
  return { ...task, steps };
}

export function toWeeklyTask(title: string, date: string): Task {
  const repeat = {
    type: 'completionDate' as const,
    interval: 1,
    unit: 'weeks' as const,
    ends: { type: 'never' as const },
  };
  return { ...toTask(title, 600), due: { date, time: null, isOptional: false }, repeat };
}

export function listStepsOf(plan: BlockPlan, tasks: Task[], now: string): RunStep[] {
  const player = new BlockPlayer(plan, toLists(tasks, now));
  return listStepsAhead(player.play, player.moment);
}

export function toStepNames(steps: RunStep[]): string[] {
  return steps.map(({ taskTitle, stepTitle }) =>
    stepTitle === 'Do it' ? taskTitle : `${taskTitle} ${stepTitle}`
  );
}

export class BlockPlayer {
  private progress: BlockProgress;

  constructor(
    private readonly plan: BlockPlan,
    private lists: BlockLists,
    progress: BlockProgress = firstBlockProgress
  ) {
    this.progress = progress;
  }

  get play(): BlockPlay {
    return { plan: this.plan, progress: this.progress };
  }

  get moment() {
    return toBlockMoment(this.plan, this.lists);
  }

  get next(): NextStep {
    return toNextStep(this.play, this.moment);
  }

  get stepName(): string {
    const { next } = this;
    const steps = next.type === 'over' ? [] : [next.step];
    const [name = 'over'] = toStepNames(steps);
    return name;
  }

  addTask(task: Task) {
    this.lists = { ...this.lists, tasks: [...this.lists.tasks, task] };
  }

  changeTask(task: Task) {
    const tasks = this.lists.tasks.map(saved => (saved.id === task.id ? task : saved));
    this.lists = { ...this.lists, tasks };
  }

  finishStep(playedSeconds?: number) {
    const { next } = this;

    if (next.type === 'over') {
      return;
    }

    const { step, progress } = next;
    const entry = this.plan.entries[progress.position];

    if (playedSeconds === undefined && entry !== undefined && isStoppedByView(step)) {
      const viewSeconds = toExpectedSeconds(step);
      this.progress = toProgressAfterViewStop(entry, progress, viewSeconds);
      this.lists = { ...this.lists, ...toListsAfterStop(this.lists, step, viewSeconds) };
      return;
    }

    const seconds = playedSeconds ?? toSecondsNeeded(step);
    this.progress = toProgressAfterStep(progress, { outcome: 'done', playedSeconds: seconds });
    const tasks = this.lists.tasks.map(task =>
      task.id === step.taskId ? finish(task, step) : task
    );
    this.lists = { ...this.lists, tasks };
  }

  skipStep(playedSeconds = 0) {
    const { progress } = this.next;
    this.progress = toProgressAfterStep(progress, { outcome: 'skipped', playedSeconds });
  }

  skipTask() {
    const { progress } = this.next;
    this.progress = toProgressAfterTaskSkip(progress, 0);
  }
}

export function playToEnd(plan: BlockPlan, lists: BlockLists, longest = 30): string[] {
  const player = new BlockPlayer(plan, lists);
  const names: string[] = [];

  while (names.length < longest && player.stepName !== 'over') {
    names.push(player.stepName);
    player.finishStep();
  }

  return names;
}

function finish(task: Task, { stepId }: RunStep): Task {
  const steps = task.steps.map(step =>
    step.id === stepId ? { ...step, status: 'done' as const } : step
  );
  const isDone = steps.every(step => step.status === 'done');
  return { ...task, steps, status: isDone ? 'done' : task.status };
}
