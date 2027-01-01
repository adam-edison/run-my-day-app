import { sleepBlock } from '../block/block.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import type { HistoryRunLevel, HistoryTreeInput, HistoryTreeStep } from './history-run-tree.domain';
import type {
  HistoryRun,
  HistoryRunPart,
  HistoryRunRecord,
  HistoryStepRunEvent,
} from './history-screen.domain';

const SKIPPED_TEXT = 'Skipped';

const stateTexts = {
  complete: 'Complete',
  stopped: 'Stopped',
  ended: 'Ended',
  inProgress: 'In progress',
};

export function toHistoryRun(
  runId: string,
  record: HistoryRunRecord,
  { time, titleOf, taskTitleOf, toStepEntry }: HistoryTreeInput
): HistoryRun {
  const { first, state, stepRuns } = record;
  const routineName = 'routineName' in first.changes ? first.changes.routineName : undefined;
  const steps = stepRuns.map(event => {
    const entry = toStepEntry(event);
    const levels = toLevels(event, first, { task: taskTitleOf(event), step: entry.title });
    return { event, entry, levels };
  });
  const seconds = toSeconds(stepRuns) + toSleepSeconds(record);
  const isTimed = state !== 'inProgress' && seconds > 0;
  return {
    id: runId,
    time,
    title: routineName ?? titleOf(first),
    kind: routineName === undefined ? first.itemType : 'routine',
    change: isTimed ? `${stateTexts[state]}, ${formatEstimate(seconds)}` : stateTexts[state],
    isOpen: false,
    parts: toParts(steps, 0, runId),
  };
}

function toSleepSeconds({ first, endedAt }: HistoryRunRecord): number {
  const isOver = first.itemId === sleepBlock.id && endedAt !== null;
  return isOver ? (Date.parse(endedAt) - Date.parse(first.occurredAt)) / 1000 : 0;
}

function toLevels(
  { itemId, changes: { taskId, place } }: HistoryStepRunEvent,
  first: HistoryRunRecord['first'],
  titles: { task: string; step: string }
): HistoryRunLevel[] {
  const routines = place.routines.map(({ key, name }) => ({ key, name, isOpen: false }));
  const task = { key: place.entryKey, name: titles.task, isOpen: false };
  const groups = place.groups.map(({ id, name, roundNumber, roundCount }) => ({
    key: `${id} ${roundNumber}`,
    name: roundCount === 1 ? name : `${name} ${roundNumber} of ${roundCount}`,
    isOpen: true,
  }));
  const step = { key: itemId, name: titles.step, isOpen: true };
  return [
    ...routines,
    ...(isTaskOfRun(first, taskId) ? [] : [task]),
    ...groups,
    ...(place.loopCount === 1 ? [] : [step]),
  ];
}

function isTaskOfRun({ itemType, itemId, changes }: HistoryRunRecord['first'], taskId: string) {
  return itemType === 'step'
    ? !('routineName' in changes) && changes.taskId === taskId
    : itemType === 'task' && itemId === taskId;
}

function toParts(steps: HistoryTreeStep[], depth: number, parentId: string): HistoryRunPart[] {
  return toSections(steps, depth).map((section, index) => {
    const [{ event, entry, levels }] = section;
    const level = levels[depth];

    if (level === undefined) {
      const { loopNumber, loopCount } = event.changes.place;
      const name = loopCount === 1 ? entry.title : `Loop ${loopNumber} of ${loopCount}`;
      return { type: 'step', id: entry.id, name, entry };
    }

    const id = `${parentId}/${index}`;
    const { name, isOpen } = level;
    const stepRuns = section.map(step => step.event);
    const change = toSectionText(stepRuns);
    return { type: 'section', id, name, change, isOpen, parts: toParts(section, depth + 1, id) };
  });
}

function toSections(
  steps: HistoryTreeStep[],
  depth: number
): [HistoryTreeStep, ...HistoryTreeStep[]][] {
  const sections: [HistoryTreeStep, ...HistoryTreeStep[]][] = [];
  let lastKey: string | undefined;

  for (const step of steps) {
    const key = step.levels[depth]?.key;
    const section = sections.at(-1);

    if (key !== undefined && key === lastKey && section !== undefined) {
      section.push(step);
    } else {
      sections.push([step]);
    }

    lastKey = key;
  }

  return sections;
}

function toSectionText(stepRuns: HistoryStepRunEvent[]): string {
  const isSkipped = stepRuns.every(({ changes }) => changes.outcome === 'skipped');
  const seconds = toSeconds(stepRuns);
  return isSkipped ? SKIPPED_TEXT : formatEstimate(seconds);
}

function toSeconds(stepRuns: HistoryStepRunEvent[]): number {
  return stepRuns.reduce((sum, { changes }) => sum + changes.realSeconds, 0);
}
