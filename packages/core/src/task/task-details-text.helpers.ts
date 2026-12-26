import { toMonthDayText } from './due-text.helpers';
import type { Repeat } from './repeat.domain';
import { toLabelDayList, toRepeatPatternText, toSentence } from './repeat-text.helpers';

export function toRepeatPatternLabel(repeat: Repeat): string {
  const text = toRepeatPatternText(repeat, toLabelDayList);
  return toSentence(text);
}

export function toRepeatEndLabel(repeat: Repeat, calendarToday: string): string {
  if (repeat.type === 'specificDates' || repeat.ends.type === 'never') {
    return '';
  }

  const { ends } = repeat;

  if (ends.type === 'onDate') {
    return `On ${toMonthDayText(ends.date, calendarToday)}`;
  }

  const times = ends.count === 1 ? 'time' : 'times';
  return `After ${ends.count} ${times}, ${ends.count - ends.completedCount} left`;
}
