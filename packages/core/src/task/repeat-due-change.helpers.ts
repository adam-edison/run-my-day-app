import { isCalendarDate } from './calendar-date.helpers';
import { parseDraftRepeat, toRepeatDraft } from './repeat-draft.helpers';
import type { RepeatDraft } from './repeat.domain';

export function toRepeatDraftForDue(
  repeat: RepeatDraft,
  anchorDates: string[],
  dueDate: string
): RepeatDraft {
  const anchorDate = anchorDates.find(isCalendarDate);

  if (repeat.preset !== 'weekly' || anchorDate === undefined || !isCalendarDate(dueDate)) {
    return repeat;
  }

  const anchored = parseDraftRepeat(repeat, anchorDate);
  return anchored.success ? toRepeatDraft(anchored.data, dueDate) : repeat;
}
