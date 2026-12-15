import { Dialog } from '../../layout/components/Dialog.component';
import type { RepeatEndDateDialogProps } from '../repeat.domain';
import { DueCalendar } from './DueCalendar.component';

export function RepeatEndDateDialog({
  endDate,
  month,
  firstDayOfWeek,
  canEdit,
  onShiftMonth,
  onShowThisMonth,
  onPressDate,
  onClose,
}: RepeatEndDateDialogProps) {
  return (
    <Dialog title="Choose the end date" isOpen isDismissible onClose={onClose}>
      <DueCalendar
        draft={endDate}
        month={month}
        shadedDates={[]}
        firstDayOfWeek={firstDayOfWeek}
        canEdit={canEdit}
        onPressDate={onPressDate}
        onShiftMonth={onShiftMonth}
        onShowThisMonth={onShowThisMonth}
      />
    </Dialog>
  );
}
