import { toTimeZoneAt, toUserDate } from '../day-and-time/user-date.helpers';
import { listTimeZoneChoices, toTimeZonePlace } from '../day-and-time/time-zone.helpers';
import type { TimeZoneChoice } from '../day-and-time/day-and-time.domain';
import { toDueText } from '../task/due-text.helpers';
import { toDueHere } from '../task/due-zone.helpers';
import type { CompletionMoment } from '../task/task.domain';
import { automaticDueTimeZone, type DialogDueInput } from './due-dialog.domain';
import { parseDialogDue } from './due-dialog.helpers';

const automaticLabel = 'Automatic';

export function toDueTimeZoneText(timeZone: string | null): string {
  return timeZone === null ? automaticLabel : toTimeZonePlace(timeZone);
}

export function toDueTimeZoneOptions({ history, now }: CompletionMoment): TimeZoneChoice[] {
  const zoneHere = toTimeZoneAt(history, now);
  const choices = listTimeZoneChoices(now);
  const here = choices.filter(({ timeZone }) => timeZone === zoneHere);
  const others = choices.filter(({ timeZone }) => timeZone !== zoneHere);
  const offsetInMinutes = here[0]?.offsetInMinutes ?? Number.NaN;
  const automatic = {
    timeZone: automaticDueTimeZone,
    label: automaticLabel,
    offsetInMinutes,
    searchTerms: [automaticLabel],
  };
  return [automatic, ...here, ...others];
}

export function toDueHereText(input: DialogDueInput, moment: CompletionMoment): string {
  const { history, now } = moment;
  const due = parseDialogDue(input).data;
  const zoneHere = toTimeZoneAt(history, now);

  if (due?.timeZone === undefined || due.timeZone === zoneHere) {
    return '';
  }

  const dueHere = toDueHere(due, moment);
  const isSameDate = dueHere.date === due.date;
  const today = toUserDate(history, now);
  const timeText = isSameDate ? dueHere.time : toDueText({ due: dueHere, today });
  return `${timeText} in ${toTimeZonePlace(zoneHere)}`;
}
