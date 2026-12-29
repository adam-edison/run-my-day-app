import type {
  RunItemParts,
  RunLevelParts,
  RunOutlineLine,
  RunOutlineNode,
  RunPart,
  RunProgress,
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
  const sections = toSections(parts, part => toItemKey(part, 0));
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
      children: sections.flatMap(section =>
        toGroupNodes({ parts: section, currentIndex, depth: depth + 1, level: 0 })
      ),
    },
  ];
}

function toGroupNodes(input: RunLevelParts): RunOutlineNode[] {
  const { parts, currentIndex, depth, level, knownPhase } = input;
  const [shown] = toShownParts(parts, currentIndex);
  const group = shown?.step.groups[level];

  if (shown === undefined || group === undefined) {
    return toStepNodes(input);
  }

  const isAroundCurrentStep = hasCurrentStep(parts, currentIndex);
  const phase = knownPhase ?? toContainerPhase(parts, currentIndex);
  const lastRound = parts.at(-1)?.step.groups[level]?.roundNumber;
  const lastRoundParts = parts.filter(part => isInRound(part, level, lastRound));
  const lastRoundKeys = lastRoundParts.map(part => toItemKey(part, level + 1));
  const itemKeys = [...new Set(lastRoundKeys)];
  const roundParts = parts.filter(part => isInRound(part, level, group.roundNumber));
  const children = itemKeys.flatMap(itemKey => {
    const ofRound = roundParts.filter(part => toItemKey(part, level + 1) === itemKey);
    const ofItem = parts.filter(part => toItemKey(part, level + 1) === itemKey);
    const isPlayedBefore = ofRound.length === 0;
    return toGroupNodes({
      parts: isPlayedBefore ? ofItem : ofRound,
      currentIndex,
      depth: depth + 1,
      level: level + 1,
      knownPhase: isPlayedBefore ? toEndedPhase(ofItem) : knownPhase,
    });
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

function toStepNodes({ parts, currentIndex, depth, knownPhase }: RunItemParts): RunOutlineNode[] {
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

function toItemKey({ step }: RunPart, level: number): string {
  return step.groups[level]?.id ?? step.stepId;
}

function isInRound({ step }: RunPart, level: number, roundNumber: number | undefined): boolean {
  return step.groups[level]?.roundNumber === roundNumber;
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
