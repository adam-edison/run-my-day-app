import {
  hasLaterOccurrence,
  isCalendarDate,
  toPreviewDates,
  toShortcutDate,
} from '@run-my-day/core/task';

import type { DuePickerProps } from '../repeat.domain';
import { DueCalendar } from './DueCalendar.component';
import { DueShortcuts } from './DueShortcuts.component';
import { RepeatFields } from './RepeatFields.component';

export function DuePicker({
  due,
  userToday,
  repeat,
  repeatError,
  canEdit,
  canSkipOccurrence,
  onChangeDue,
  onChangeRepeat,
  onSkipOccurrence,
}: DuePickerProps) {
  const { today, firstDayOfWeek } = userToday;
  const isDueValid = isCalendarDate(due.date);
  const focusDate = isDueValid ? due.date : today;
  const isRepeating = repeat.preset !== 'none';
  const preview = { dueDate: due.date, repeat, firstDayOfWeek };
  const canSkip = canSkipOccurrence && isDueValid && hasLaterOccurrence(preview);
  const shadedDates = isDueValid && isRepeating ? toPreviewDates(preview) : [];

  return (
    <>
      <DueShortcuts
        canEdit={canEdit}
        canSkip={canSkip}
        isRepeating={isRepeating}
        onChooseShortcut={shortcut =>
          onChangeDue({ ...due, date: toShortcutDate(shortcut, today) })
        }
        onSkipOccurrence={onSkipOccurrence}
      />
      <DueCalendar
        label="Calendar"
        focusDate={focusDate}
        today={today}
        chosenDates={[due.date]}
        shadedDates={shadedDates}
        firstDayOfWeek={firstDayOfWeek}
        canEdit={canEdit}
        onPressDate={date => onChangeDue({ ...due, date })}
      />
      <RepeatFields
        repeat={repeat}
        dueDate={due.date}
        focusDate={focusDate}
        today={today}
        repeatError={repeatError}
        firstDayOfWeek={firstDayOfWeek}
        canEdit={canEdit}
        onChangeRepeat={onChangeRepeat}
      />
    </>
  );
}
