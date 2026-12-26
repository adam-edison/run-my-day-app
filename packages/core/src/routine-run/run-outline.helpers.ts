import type {
  RunOutlineLine,
  RunOutlineNode,
  RunPart,
  RunProgress,
  RunStepParts,
} from './run-outline.domain';
import { toContainerDetail, toLoopDetail, toPositionText } from './run-outline-text.helpers';
import { toContainerPhase, toEndedPhase } from './run-outline-phase.helpers';

export function toRunOutline(
  { steps, currentIndex, skippedIndexes }: RunProgress,
  pressedKeys: ReadonlySet<string>
): RunOutlineLine[] {
  const parts = steps.map((step, index) => ({
    step,
    index,
    isSkipped: skippedIndexes.includes(index),
  }));
  const nodes = toRoutineNodes(parts, currentIndex, 0);
  return toShownLines(nodes, pressedKeys, false);
}

function toShownLines(
  nodes: RunOutlineNode[],
  pressedKeys: ReadonlySet<string>,
  isParentAroundCurrentStep: boolean
): RunOutlineLine[] {
  return nodes.flatMap(node => {
    const isOpenAtFirst = isParentAroundCurrentStep && node.line.kind === 'group';
    const fold = toFold(node, pressedKeys.has(node.line.key) !== isOpenAtFirst);
    const isOpen = fold === 'open' || fold === 'keptOpen';
    const children = isOpen
      ? toShownLines(node.children, pressedKeys, node.isAroundCurrentStep)
      : [];
    return [{ ...node.line, fold }, ...children];
  });
}

function toFold(node: RunOutlineNode, isOpen: boolean): RunOutlineLine['fold'] {
  if (node.children.length === 0) {
    return 'none';
  }

  if (node.isAroundCurrentStep) {
    return 'keptOpen';
  }

  return isOpen ? 'open' : 'closed';
}

function toRoutineNodes(parts: RunPart[], currentIndex: number, depth: number): RunOutlineNode[] {
  const sections = toSections(parts, ({ step }) => step.routines[depth]?.key ?? step.entryKey);
  return sections.flatMap(section => {
    const [first] = section;
    const name = first?.step.routines[depth]?.name;
    const phase = toContainerPhase(section, currentIndex);

    if (first === undefined || name === undefined) {
      return toTaskNodes(section, currentIndex, depth);
    }

    return [
      {
        line: {
          key: `routine:${depth}:${first.index}`,
          depth,
          kind: 'routine',
          name,
          detail: toContainerDetail(section, phase),
          estimateSeconds: toSeconds(section),
          phase,
        },
        isAroundCurrentStep: hasCurrentStep(section, currentIndex),
        children: toRoutineNodes(section, currentIndex, depth + 1),
      },
    ];
  });
}

function toTaskNodes(parts: RunPart[], currentIndex: number, depth: number): RunOutlineNode[] {
  const [first] = parts;

  if (first === undefined) {
    return [];
  }

  const phase = toContainerPhase(parts, currentIndex);
  const sections = toSections(parts, ({ step }) => step.group?.id ?? step.stepId);
  return [
    {
      line: {
        key: first.step.entryKey,
        depth,
        kind: 'task',
        name: first.step.taskTitle,
        detail: toContainerDetail(parts, phase),
        estimateSeconds: toSeconds(parts),
        phase,
      },
      isAroundCurrentStep: hasCurrentStep(parts, currentIndex),
      children: sections.flatMap(section => toGroupNodes(section, currentIndex, depth + 1)),
    },
  ];
}

function toGroupNodes(parts: RunPart[], currentIndex: number, depth: number): RunOutlineNode[] {
  const [shown] = toShownParts(parts, currentIndex);
  const group = shown?.step.group ?? null;

  if (shown === undefined || group === null) {
    return toStepNodes({ parts, currentIndex, depth });
  }

  const isAroundCurrentStep = hasCurrentStep(parts, currentIndex);
  const phase = toContainerPhase(parts, currentIndex);
  const lastRound = parts.at(-1)?.step.group?.roundNumber;
  const lastRoundParts = parts.filter(({ step }) => step.group?.roundNumber === lastRound);
  const lastRoundStepIds = lastRoundParts.map(({ step }) => step.stepId);
  const stepIds = [...new Set(lastRoundStepIds)];
  const roundParts = parts.filter(({ step }) => step.group?.roundNumber === group.roundNumber);
  const children = stepIds.flatMap(stepId => {
    const ofRound = roundParts.filter(({ step }) => step.stepId === stepId);
    const isPlayedBefore = ofRound.length === 0;
    const ofStep = parts.filter(({ step }) => step.stepId === stepId);
    return isPlayedBefore
      ? toStepNodes({
          parts: ofStep,
          currentIndex,
          depth: depth + 1,
          knownPhase: toEndedPhase(ofStep),
        })
      : toStepNodes({ parts: ofRound, currentIndex, depth: depth + 1 });
  });
  return [
    {
      line: {
        key: `${shown.step.entryKey}:${group.id}`,
        depth,
        kind: 'group',
        name: group.name,
        detail: isAroundCurrentStep
          ? toPositionText(group.roundNumber, group.roundCount)
          : toLoopDetail({ number: group.roundNumber, count: group.roundCount, phase }),
        estimateSeconds: group.estimateSeconds,
        phase,
      },
      isAroundCurrentStep,
      children,
    },
  ];
}

function toStepNodes({ parts, currentIndex, depth, knownPhase }: RunStepParts): RunOutlineNode[] {
  const [shown] = toShownParts(parts, currentIndex);

  if (shown === undefined) {
    return [];
  }

  const { step } = shown;
  const isCurrent = shown.index === currentIndex;
  const phase = knownPhase ?? (isCurrent ? 'current' : toContainerPhase(parts, currentIndex));
  return [
    {
      line: {
        key: `${step.entryKey}:${step.stepId}`,
        depth,
        kind: 'step',
        name: step.stepTitle,
        detail: toLoopDetail({ number: step.loopNumber, count: step.loopCount, phase }),
        estimateSeconds: step.estimateSeconds * step.loopCount,
        phase,
      },
      isAroundCurrentStep: isCurrent,
      children: [],
    },
  ];
}

function hasCurrentStep(parts: RunPart[], currentIndex: number): boolean {
  return parts.some(({ index }) => index === currentIndex);
}

function toShownParts(parts: RunPart[], currentIndex: number): RunPart[] {
  const left = parts.filter(({ index }) => index >= currentIndex);
  return left.length === 0 ? parts.slice(-1) : left.slice(0, 1);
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
