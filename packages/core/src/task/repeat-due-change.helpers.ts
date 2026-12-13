import { z } from 'zod';

import { parseDraftRepeat, toRepeatDraft } from './repeat-draft.helpers';
import type { RepeatDraft } from './repeat.domain';

const dateSchema = z.iso.date();

export function toRepeatDraftForDue(
  repeat: RepeatDraft,
  anchorDates: string[],
  dueDate: string
): RepeatDraft {
  const isRulePreset = repeat.preset !== 'none' && repeat.preset !== 'custom';
  const anchorDate = anchorDates.find(isDate);

  if (!isRulePreset || anchorDate === undefined || !isDate(dueDate)) {
    return repeat;
  }

  const anchored = parseDraftRepeat(repeat, anchorDate);

  if (!anchored.success) {
    return repeat;
  }

  const moved = toRepeatDraft(anchored.data, dueDate);
  const reparsed = parseDraftRepeat(moved, dueDate);
  return reparsed.success ? toRepeatDraft(reparsed.data, dueDate) : moved;
}

function isDate(text: string): boolean {
  return dateSchema.safeParse(text).success;
}
