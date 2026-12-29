import { toCountText } from '../task/task-estimate.helpers';
import type { RunStep } from './routine-run.domain';
import type { LoopDetail, RunLinePhase, RunPart, RunPlace } from './run-outline.domain';

const SKIPPED_TEXT = 'skipped';

export function toRunPlace({ group, loopNumber, loopCount }: RunStep): RunPlace {
  const hasRounds = group !== null && group.roundCount > 1;
  const round = hasRounds ? toPositionText(group.roundNumber, group.roundCount) : '';
  const loop = loopCount === 1 ? '' : `Loop ${toPositionText(loopNumber, loopCount)}`;
  const positions = [round, loop].filter(text => text !== '');
  return { groupName: hasRounds ? group.name : '', positionText: positions.join(', ') };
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
