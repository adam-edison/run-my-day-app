import type { RunStep } from './routine-run.domain';
import type { RunLinePhase, RunOutlineLine, RunPart, RunProgress } from './run-outline.domain';

export function toRunOutline(progress: RunProgress): RunOutlineLine[] {
  const { routineName, steps, currentIndex } = progress;
  const parts = steps.map((step, index) => ({ step, index }));
  const line: RunOutlineLine = {
    key: 'routine',
    depth: 0,
    kind: 'routine',
    name: routineName,
    position: null,
    estimateSeconds: toSeconds(parts),
    phase: 'left',
  };
  return [line, ...toRoutineLines(parts, currentIndex, 0)];
}

export function toLoopText(step: RunStep): string {
  return step.loopCount === 1 ? '' : `Loop ${step.loopNumber} of ${step.loopCount}`;
}

function toRoutineLines(parts: RunPart[], currentIndex: number, depth: number): RunOutlineLine[] {
  const lineDepth = depth + 1;
  const sections = toSections(parts, ({ step }) => step.routines[depth]?.key ?? step.entryKey);
  return sections.flatMap(section => {
    const [first] = section;
    const name = first?.step.routines[depth]?.name;

    if (first === undefined || name === undefined) {
      return toTaskLines(section, currentIndex, lineDepth);
    }

    const line: RunOutlineLine = {
      key: `routine:${depth}:${first.index}`,
      depth: lineDepth,
      kind: 'routine',
      name,
      position: null,
      estimateSeconds: toSeconds(section),
      phase: toContainerPhase(section, currentIndex),
    };
    return [line, ...toRoutineLines(section, currentIndex, lineDepth)];
  });
}

function toTaskLines(parts: RunPart[], currentIndex: number, depth: number): RunOutlineLine[] {
  const [first] = parts;

  if (first === undefined) {
    return [];
  }

  const line: RunOutlineLine = {
    key: first.step.entryKey,
    depth,
    kind: 'task',
    name: first.step.taskTitle,
    position: null,
    estimateSeconds: toSeconds(parts),
    phase: toContainerPhase(parts, currentIndex),
  };
  const sections = toSections(parts, ({ step }) => step.group?.id ?? step.stepId);
  const lines = sections.flatMap(section => toGroupLines(section, currentIndex, depth + 1));
  return [line, ...lines];
}

function toGroupLines(parts: RunPart[], currentIndex: number, depth: number): RunOutlineLine[] {
  const [shown] = toShownParts(parts, currentIndex);
  const group = shown?.step.group ?? null;

  if (group === null) {
    return toStepLines(parts, currentIndex, depth);
  }

  const line: RunOutlineLine = {
    key: `${shown?.step.entryKey ?? ''}:${group.id}`,
    depth,
    kind: 'group',
    name: group.name,
    position: group.roundCount === 1 ? null : `${group.roundNumber} of ${group.roundCount}`,
    estimateSeconds: group.estimateSeconds,
    phase: toContainerPhase(parts, currentIndex),
  };
  const lastRound = parts.at(-1)?.step.group?.roundNumber;
  const lastRoundParts = parts.filter(({ step }) => step.group?.roundNumber === lastRound);
  const lastRoundStepIds = lastRoundParts.map(({ step }) => step.stepId);
  const stepIds = [...new Set(lastRoundStepIds)];
  const roundParts = parts.filter(({ step }) => step.group?.roundNumber === group.roundNumber);
  const stepLines = stepIds.flatMap(stepId => {
    const ofRound = roundParts.filter(({ step }) => step.stepId === stepId);
    const isPlayedBefore = ofRound.length === 0;
    const ofStep = parts.filter(({ step }) => step.stepId === stepId);
    const lines = toStepLines(isPlayedBefore ? ofStep : ofRound, currentIndex, depth + 1);
    return isPlayedBefore
      ? lines.map(stepLine => ({ ...stepLine, phase: 'done' as const }))
      : lines;
  });
  return [line, ...stepLines];
}

function toStepLines(parts: RunPart[], currentIndex: number, depth: number): RunOutlineLine[] {
  const [shown] = toShownParts(parts, currentIndex);

  if (shown === undefined) {
    return [];
  }

  const { step } = shown;
  const isCurrent = shown.index === currentIndex;
  return [
    {
      key: `${step.entryKey}:${step.stepId}`,
      depth,
      kind: 'step',
      name: step.stepTitle,
      position: step.loopCount === 1 ? null : `${step.loopNumber} of ${step.loopCount}`,
      estimateSeconds: step.estimateSeconds * step.loopCount,
      phase: isCurrent ? 'current' : toContainerPhase(parts, currentIndex),
    },
  ];
}

function toShownParts(parts: RunPart[], currentIndex: number): RunPart[] {
  const left = parts.filter(({ index }) => index >= currentIndex);
  return left.length === 0 ? parts.slice(-1) : left.slice(0, 1);
}

function toContainerPhase(parts: RunPart[], currentIndex: number): RunLinePhase {
  return parts.every(({ index }) => index < currentIndex) ? 'done' : 'left';
}

function toSeconds(parts: RunPart[]): number {
  return parts.reduce((total, { step }) => total + step.estimateSeconds, 0);
}

function toSections(parts: RunPart[], toKey: (part: RunPart) => string): RunPart[][] {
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
