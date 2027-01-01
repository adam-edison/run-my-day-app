import type {
  RoutineRunPhase,
  RoutineRunSnapshot,
  RoutineRunState,
  RunEnding,
} from './routine-run.domain';
import type { RunBlock } from './run-block.domain';
import { toCurrentCountsFrom } from './run-extension.helpers';
import { toCurrentEndsAt, toViewEndsAt } from './run-time.helpers';

export function toRunState(snapshot: RoutineRunSnapshot): Omit<RoutineRunState, 'background'> {
  const { runId, source, name, timeZone, steps, currentIndex, notes } = snapshot.context;
  const { pausedAt, pauseSeconds, skippedIndexes, currentStartedAt } = snapshot.context;
  const { announcesStart, announcesEnd, music, completedInnerRuns } = snapshot.context;
  const { awayTaskIds, stoppedTaskIds, block, nextBlock } = snapshot.context;
  const currentEndsAt = toCurrentEndsAt(snapshot.context);
  const isPausedInOvertime = pausedAt !== null && pausedAt >= currentEndsAt;
  return {
    phase: toRunPhase(snapshot),
    runId,
    source,
    name,
    announcesStart,
    announcesEnd,
    music,
    steps,
    currentIndex,
    skippedIndexes,
    currentStartedAt,
    currentCountsFrom: toCurrentCountsFrom(snapshot.context),
    currentEndsAt,
    viewEndsAt: toViewEndsAt(snapshot.context),
    pausedAt,
    pauseSeconds,
    isOvertime: isPausedInOvertime || snapshot.matches({ active: { run: 'overtime' } }),
    timeZone,
    notes,
    openTaskIds: [...awayTaskIds, ...stoppedTaskIds],
    completedInnerRuns,
    ...toBlockState(block),
    nextBlock,
  };
}

export function toRunPhase(snapshot: RoutineRunSnapshot): RoutineRunPhase {
  if (typeof snapshot.value === 'string') {
    return snapshot.value === 'opening' ? 'loading' : snapshot.value;
  }

  const { run } = snapshot.value.active;

  if (typeof run === 'object') {
    return 'paused';
  }

  return run === 'advancing' || run === 'overtime' ? 'running' : run;
}

export function toRunEnding({
  phase,
  source,
  steps,
  skippedIndexes,
}: Pick<RoutineRunState, 'phase' | 'source' | 'steps' | 'skippedIndexes'>): RunEnding {
  if (source.type === 'block') {
    return 'ended';
  }

  if (phase === 'stopped') {
    return 'stopped';
  }

  const isSkippedEarlier = steps.some(
    ({ returned }) => returned?.origin.source.id === source.id && returned.skippedStepIds.length > 0
  );
  const isSkipped = skippedIndexes.length > 0 || isSkippedEarlier;
  const hasOpenStep = source.type !== 'routine' && isSkipped;
  return hasOpenStep ? 'ended' : 'complete';
}

function toBlockState(
  block: RunBlock | null
): Pick<
  RoutineRunState,
  'blockEndsAt' | 'bufferMinutes' | 'blockAnnouncements' | 'isBlockRepeating'
> {
  return {
    blockEndsAt: block?.endsAt ?? null,
    bufferMinutes: block?.bufferMinutes ?? 0,
    blockAnnouncements: block?.announcements ?? null,
    isBlockRepeating: block?.plan.isRepeating ?? false,
  };
}
