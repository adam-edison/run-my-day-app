import { toPauseEndsAt } from '../routine-run/run-pause.helpers';
import type { AnnouncedRun, PauseSpan, PlannedAnnouncement } from './announcement.domain';
import {
  toBlockEndText,
  toBlockStartText,
  toBlockWarningText,
  toLateBlockWarningText,
  toOverbookedText,
} from './announcement-texts.helpers';

const MILLISECONDS_PER_SECOND = 1000;
const MILLISECONDS_PER_MINUTE = 60_000;

export function toBlockStarts({ name, blockAnnouncements }: AnnouncedRun): PlannedAnnouncement[] {
  if (blockAnnouncements === null) {
    return [];
  }

  const { startedAt: dueAt, overbookedMinutes } = blockAnnouncements;
  const { announcesStart, announcesOverbooked } = blockAnnouncements;
  const startText = toBlockStartText(name);
  const overbookedText = toOverbookedText(name, overbookedMinutes);
  const start = { kind: 'blockStart' as const, key: 'block:start', text: startText, dueAt };
  const overbooked = {
    kind: 'overbooked' as const,
    key: 'block:overbooked',
    text: overbookedText,
    dueAt,
  };
  return [
    ...(announcesStart ? [start] : []),
    ...(announcesOverbooked && overbookedMinutes > 0 ? [overbooked] : []),
  ];
}

export function toBlockWarnings(
  run: AnnouncedRun,
  workEndsAt: number,
  pauses: PauseSpan[]
): PlannedAnnouncement[] {
  const { name, blockEndsAt, blockAnnouncements } = run;

  if (blockEndsAt === null || blockAnnouncements?.announcesWarning !== true) {
    return [];
  }

  const { warningSeconds, endSetAt } = blockAnnouncements;
  const warnsAt = blockEndsAt - warningSeconds * MILLISECONDS_PER_SECOND;
  const knownAt = Math.max(warnsAt, endSetAt);
  const saidAt = [...pauses, ...toOpenPause(run)].reduce(toMomentAfterPause, knownAt);

  if (saidAt >= blockEndsAt) {
    return [];
  }

  const text =
    saidAt === warnsAt
      ? toBlockWarningText(name, warningSeconds)
      : toLateBlockWarningText(name, blockEndsAt - saidAt);
  const dueAt = saidAt < workEndsAt ? saidAt : Number.POSITIVE_INFINITY;
  return [{ kind: 'blockWarning', key: `block:warning:${blockEndsAt}`, text, dueAt }];
}

export function toBlockEnds(run: AnnouncedRun, workEndsAt: number): PlannedAnnouncement[] {
  const { name, phase, steps, blockEndsAt, blockAnnouncements } = run;
  const isEmpty = phase === 'complete' && steps.length === 0;

  if (blockEndsAt === null || blockAnnouncements?.announcesEnd !== true || isEmpty) {
    return [];
  }

  const isOver = phase === 'complete' || phase === 'stopped';
  const dueAt = isOver ? run.currentStartedAt : Math.min(workEndsAt, blockEndsAt);
  return [{ kind: 'blockEnd', key: `block:end:${dueAt}`, text: toBlockEndText(name), dueAt }];
}

export function listLateWarningTexts(run: AnnouncedRun): string[] {
  const { name, phase, currentStartedAt, blockEndsAt, blockAnnouncements } = run;
  const isOver = phase === 'complete' || phase === 'stopped';

  if (isOver || blockEndsAt === null || blockAnnouncements?.announcesWarning !== true) {
    return [];
  }

  const warningMilliseconds = blockAnnouncements.warningSeconds * MILLISECONDS_PER_SECOND;
  const longestLeft = Math.min(warningMilliseconds, blockEndsAt - currentStartedAt);
  const minuteCount = Math.ceil(longestLeft / MILLISECONDS_PER_MINUTE);
  return Array.from({ length: Math.max(0, minuteCount) }, (_, index) =>
    toLateBlockWarningText(name, (minuteCount - 1 - index) * MILLISECONDS_PER_MINUTE)
  );
}

function toMomentAfterPause(moment: number, { heldFrom, endsAt }: PauseSpan): number {
  return heldFrom <= moment && moment < endsAt ? endsAt : moment;
}

function toOpenPause({ pausedAt, pauseSeconds }: AnnouncedRun): PauseSpan[] {
  return pausedAt === null
    ? []
    : [
        {
          startedAt: pausedAt,
          heldFrom: pausedAt,
          endsAt: toPauseEndsAt({ pausedAt, pauseSeconds }),
        },
      ];
}
