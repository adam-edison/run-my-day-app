import { listComingBlockTexts, toSpeechTexts } from '../../../src/announcement/announcement';
import { listPausedRunStates, toRoutineRunState } from '../../../src/routine-run/routine-run';
import type { CalendarDay } from '../block-run/calendar-day';

export function listSpeechTexts(day: CalendarDay, runnableTexts: string[]): string[] {
  const snapshot = day.requireActor().getSnapshot();
  const run = toRoutineRunState(snapshot);
  const pausedRuns = listPausedRunStates(snapshot);
  const blockTexts = listComingBlockTexts(snapshot.context).flatMap(readTexts => readTexts());
  return toSpeechTexts({ run, pausedRuns, blockTexts, runnableTexts });
}
