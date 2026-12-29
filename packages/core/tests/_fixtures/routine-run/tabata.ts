import type { RunOutlineLine } from '../../../src/routine-run/run-outline.domain';
import type { RunStep } from '../../../src/routine-run/routine-run.domain';
import { toTask } from '../routine-editor/ready-routine-editor';

export function toTabata(loopCount: number, finished: { work: number; rest: number }) {
  const task = toTask('Tabata', 60);
  const [step] = task.steps;
  const base = { ...step, id: 'break', title: 'Set break', estimateSeconds: 60 };
  const inRound = { ...base, groupId: 'round', loopCount: 1, waitForDone: false };
  const work = { ...inRound, id: 'work', title: 'Work', estimateSeconds: 20 };
  const rest = { ...inRound, id: 'rest', title: 'Rest', estimateSeconds: 10 };
  const progress = { status: 'ready' as const, timeSpentSeconds: null, finishedLoops: 0 };
  const plain = { loopCount: 1, waitForDone: false, groupId: null, finishedRounds: 0 };
  return {
    ...task,
    groups: [{ id: 'round', name: 'Round', loopCount, position: 0 }],
    steps: [
      { ...work, ...progress, finishedRounds: finished.work },
      { ...rest, ...progress, finishedRounds: finished.rest },
      { ...base, ...progress, ...plain },
    ],
  };
}

export function toTexts(steps: RunStep[]): string[] {
  return steps.map(({ stepTitle, groups }) => {
    const rounds = groups.map(({ roundNumber, roundCount }) => `${roundNumber}/${roundCount}`);
    return [stepTitle, ...rounds].join(' ');
  });
}

export function toRows(lines: RunOutlineLine[]) {
  return lines.map(line => [line.name, line.detail, line.fold]);
}
