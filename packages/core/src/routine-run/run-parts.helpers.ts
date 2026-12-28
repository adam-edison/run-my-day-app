import type { BackgroundTask } from './background-task.domain';
import { toBackgroundEndsAt } from './background-task.helpers';
import type { RoutineRunState } from './routine-run.domain';
import type { RunOutlineNode, RunPart, RunProgress } from './run-outline.domain';

export function toRunParts(progress: RunProgress): RunPart[] {
  const { steps, currentIndex, skippedIndexes } = progress;
  const sentTasks = new Map<number, BackgroundTask>();
  const sent = listSentTasks(progress);
  sent.forEach(task => {
    const entryKey = task.steps[0]?.entryKey;
    const playedKeys = steps.slice(0, currentIndex).map(step => step.entryKey);
    const sentIndex = playedKeys.lastIndexOf(entryKey ?? '');
    sentTasks.set(sentIndex, task);
  });
  return steps.flatMap((step, index) => {
    const task = sentTasks.get(index);
    const part = { step, index, isSkipped: skippedIndexes.includes(index), backgroundEndsAt: null };
    return task === undefined ? [part] : toSentParts(task, index);
  });
}

export function toRunPositionText(state: RoutineRunState): string {
  const waitingSteps = listSentTasks(state)
    .filter(task => task.endedAt === null)
    .flatMap(task => task.steps.slice(1));
  const stepCount = state.steps.length + waitingSteps.length;
  const position = Math.min(state.currentIndex + 1, state.steps.length);
  return `Step ${position} of ${stepCount}`;
}

export function withOwnKeys(
  nodes: RunOutlineNode[],
  counts: Map<string, number>
): RunOutlineNode[] {
  return nodes.map(node => {
    const { key } = node.line;
    const count = counts.get(key) ?? 0;
    counts.set(key, count + 1);
    const line = count === 0 ? node.line : { ...node.line, key: `${key}#${count}` };
    return { ...node, line, children: withOwnKeys(node.children, counts) };
  });
}

export function hasBackgroundStep(parts: RunPart[]): boolean {
  return parts.some(({ backgroundEndsAt }) => backgroundEndsAt !== null);
}

function listSentTasks({
  runId,
  background,
}: Pick<RunProgress, 'runId' | 'background'>): BackgroundTask[] {
  return background.filter(task => task.hostRunId === runId);
}

function toSentParts(task: BackgroundTask, sentIndex: number): RunPart[] {
  const isCounting = task.endedAt === null;
  const shown = isCounting ? task.steps : task.steps.slice(0, task.currentIndex);
  return shown.map((step, index) => ({
    step,
    index: index < task.currentIndex ? sentIndex : Number.POSITIVE_INFINITY,
    isSkipped: false,
    backgroundEndsAt: isCounting && index === task.currentIndex ? toBackgroundEndsAt(task) : null,
  }));
}
