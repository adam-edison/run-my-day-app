import type { BackgroundTask } from './background-task.domain';
import { toBackgroundEndsAt } from './background-step.helpers';
import { listFirstBackgroundSteps } from './background-task.helpers';
import type { RoutineRunState } from './routine-run.domain';
import type { RunStep } from './saved-run.domain';
import type { RunOutlineNode, RunPart, RunProgress } from './run-outline.domain';

export function toRunParts(progress: RunProgress): RunPart[] {
  const { steps, currentIndex, skippedIndexes } = progress;
  const playedKeys = steps.slice(0, currentIndex).map(step => step.entryKey);
  const sent = listSentTasks(progress).map(task => {
    const lastIndex = playedKeys.lastIndexOf(task.steps[0]?.entryKey ?? '');
    const stepCount = listFirstBackgroundSteps(task.steps).length;
    return { task, firstIndex: lastIndex - stepCount + 1, lastIndex };
  });
  return steps.flatMap((step, index) => {
    const own = sent.find(({ firstIndex, lastIndex }) => index >= firstIndex && index <= lastIndex);

    if (own === undefined) {
      return [{ step, index, isSkipped: skippedIndexes.includes(index), backgroundEndsAt: null }];
    }

    const { task, firstIndex, lastIndex } = own;
    const part = toSentPart(task, step, { stepIndex: index - firstIndex, runIndex: index });
    return index === lastIndex ? [part, ...listLaterParts(task)] : [part];
  });
}

export function toRunPositionText(state: RoutineRunState): string {
  const waitingSteps = listSentTasks(state).flatMap(listLaterParts);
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

export function toSections(parts: RunPart[], toKey: (part: RunPart) => string): RunPart[][] {
  const sections: RunPart[][] = [];
  let lastKey: string | null = null;

  for (const part of parts) {
    const key = toKey(part);

    if (key === lastKey) {
      sections.at(-1)?.push(part);
    } else {
      sections.push([part]);
    }

    lastKey = key;
  }

  return sections;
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

function toSentPart(
  task: BackgroundTask,
  step: RunStep,
  { stepIndex, runIndex }: { stepIndex: number; runIndex: number }
): RunPart {
  const isCounting = task.endedAt === null && stepIndex === task.currentIndex;
  return {
    step,
    index: stepIndex < task.currentIndex ? runIndex : Number.POSITIVE_INFINITY,
    isSkipped: false,
    backgroundEndsAt: isCounting ? toBackgroundEndsAt(task) : null,
  };
}

function listLaterParts(task: BackgroundTask): RunPart[] {
  const { length } = listFirstBackgroundSteps(task.steps);
  const later = task.endedAt === null ? task.steps.slice(length) : [];
  return later.map(step => ({
    step,
    index: Number.POSITIVE_INFINITY,
    isSkipped: false,
    backgroundEndsAt: null,
  }));
}
