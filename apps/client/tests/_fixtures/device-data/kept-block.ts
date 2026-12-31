import type { EventMemory } from '@run-my-day/core/routine-run';

export function toKeptMemory(eventId: string): EventMemory {
  const progress = {
    position: 0,
    hasPassPlayed: true,
    playCount: 1,
    passCount: 0,
    entryRun: null,
    completedTaskIds: [],
    outTaskIds: [],
    skippedLoops: [],
    stoppedTasks: [],
  };
  const block = {
    eventId,
    blockId: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
    blockName: 'Morning',
    endsAt: Date.parse('2026-12-16T08:00:00.000Z'),
    runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
    state: 'finished' as const,
    hasRun: true,
    play: { plan: { isRepeating: false, entries: [] }, progress },
  };
  return { blocks: [block], toldEventIds: [] };
}
