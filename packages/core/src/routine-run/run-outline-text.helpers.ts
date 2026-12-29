import { toCountText } from '../task/task-estimate.helpers';
import type { RunStep } from './routine-run.domain';
import type { LoopDetail, RunLinePhase, RunPart, RunPlace } from './run-outline.domain';

const SKIPPED_TEXT = 'skipped';

export function toRunPlaces({ groups, loopNumber, loopCount }: RunStep): RunPlace[] {
  const loopTexts = loopCount === 1 ? [] : [`Loop ${toPositionText(loopNumber, loopCount)}`];
  const looped = groups.filter(group => group.roundCount > 1);

  if (looped.length === 0) {
    return loopTexts.map(positionText => ({ groupName: '', positionText }));
  }

  return looped.map(({ name, roundNumber, roundCount }, index) => {
    const isOwnGroup = index === looped.length - 1;
    const texts = [toPositionText(roundNumber, roundCount), ...(isOwnGroup ? loopTexts : [])];
    return { groupName: name, positionText: texts.join(', ') };
  });
}

export function toContainerDetail(parts: RunPart[], phase: RunLinePhase): string {
  if (phase === 'skipped') {
    return SKIPPED_TEXT;
  }

  const stepKeys = parts.map(({ step }) => `${step.entryKey}:${step.stepId}`);
  return toCountText(new Set(stepKeys).size, 'step');
}

export function toLoopDetail({ number, count, phase }: LoopDetail): string {
  if (phase === 'skipped') {
    return SKIPPED_TEXT;
  }

  if (count === 1) {
    return '';
  }

  const loopText = `loop ${toPositionText(number, count)}`;
  const details = {
    current: loopText,
    background: loopText,
    done: toPositionText(count, count),
    left: `${count} loops`,
  };
  return details[phase];
}

export function toPositionText(number: number, count: number): string {
  return count === 1 ? '' : `${number} of ${count}`;
}
