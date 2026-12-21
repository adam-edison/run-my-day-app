import type { Task } from '@run-my-day/core/task';

const roundId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';

export function toTabataTask(isGrouped: boolean): Task {
  const groupId = isGrouped ? roundId : null;
  return {
    id: 'a',
    createdAt: '2026-12-10T10:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    status: 'ready',
    priority: 'none',
    notes: '',
    due: null,
    repeat: null,
    title: 'Tabata',
    groups: isGrouped ? [{ id: roundId, name: 'Round', loopCount: 8, position: 0 }] : [],
    steps: [
      toTabataStep('7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', 'Work', groupId),
      toTabataStep('8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', 'Rest', groupId),
      toTabataStep('6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7', 'Set break', null),
    ],
  };
}

function toTabataStep(id: string, title: string, groupId: string | null) {
  return {
    id,
    title,
    estimateSeconds: 30,
    loopCount: 1,
    waitForDone: false,
    groupId,
    status: 'ready' as const,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  };
}
