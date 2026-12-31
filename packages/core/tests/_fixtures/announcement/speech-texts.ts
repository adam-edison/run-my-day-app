import { toSpeechTexts } from '../../../src/announcement/announcement';
import { listRunStates } from '../../../src/routine-run/routine-run';
import type { CalendarDay } from '../block-run/calendar-day';

export function readSpeechTexts(day: CalendarDay): string[] {
  const { state } = day;
  const listed = listRunStates(day.requireActor().getSnapshot());
  const states = listed.map(run => run.state);
  const otherRuns = states.filter(({ runId }) => runId !== state.runId);
  return toSpeechTexts(state, { otherRuns, dayTexts: [], runnableTexts: [] });
}
