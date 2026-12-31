import { listDayTexts, toSpeechTexts } from '../../../src/announcement/announcement';
import { listPausedRunStates, toRoutineRunState } from '../../../src/routine-run/routine-run';
import type { CalendarDay } from '../block-run/calendar-day';

export function listSpeechTexts(day: CalendarDay, runnableTexts: string[]): string[] {
  const snapshot = day.requireActor().getSnapshot();
  const run = toRoutineRunState(snapshot);
  const pausedRuns = listPausedRunStates(snapshot);
  const dayTexts = readDayTexts(day, { announcesFreeTime: false });
  return toSpeechTexts({ run, pausedRuns, dayTexts, runnableTexts });
}

export function readDayTexts(
  day: CalendarDay,
  { announcesFreeTime }: { announcesFreeTime: boolean }
): string[] {
  const { context } = day.requireActor().getSnapshot();
  const parts = listDayTexts(context, { now: Date.now(), announcesFreeTime });
  const texts = parts.flatMap(part => (Array.isArray(part) ? part : part()));
  return [...new Set(texts)];
}
