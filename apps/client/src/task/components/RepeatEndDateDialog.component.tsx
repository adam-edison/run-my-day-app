import { isCalendarDate } from '@run-my-day/core/task';

import { Dialog } from '../../layout/components/Dialog.component';
import { useUserToday } from '../hooks/use-user-today.hook';
import type { RepeatEndDateDialogProps } from '../repeat.domain';
import { DueCalendar } from './DueCalendar.component';

export function RepeatEndDateDialog({
  endDate,
  canEdit,
  onChooseDate,
  onClose,
}: RepeatEndDateDialogProps) {
  const { today, firstDayOfWeek } = useUserToday();
  const isEndDateValid = isCalendarDate(endDate);

  return (
    <Dialog
      title="Choose the end date"
      closeLabel="Close the end date picker"
      isOpen
      isDismissible
      onClose={onClose}
    >
      <DueCalendar
        label="End date calendar"
        focusDate={isEndDateValid ? endDate : today}
        today={today}
        chosenDates={isEndDateValid ? [endDate] : []}
        shadedDates={[]}
        firstDayOfWeek={firstDayOfWeek}
        canEdit={canEdit}
        onPressDate={date => {
          onClose();
          onChooseDate(date);
        }}
      />
    </Dialog>
  );
}
