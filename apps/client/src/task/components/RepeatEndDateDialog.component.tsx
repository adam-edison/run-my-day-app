import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { RepeatEndDateDialogProps } from '../repeat.domain';
import { DueCalendar } from './DueCalendar.component';

export function RepeatEndDateDialog({
  endDate,
  hint,
  firstDate,
  today,
  month,
  firstDayOfWeek,
  canEdit,
  onShiftMonth,
  onShowThisMonth,
  onPressDate,
  onClose,
}: RepeatEndDateDialogProps) {
  return (
    <Dialog title="Choose the end date" isOpen onClose={onClose}>
      {hint !== '' && <ThemedText variant="muted">{hint}</ThemedText>}
      <DueCalendar
        draft={endDate}
        today={today}
        month={month}
        shadedDates={[]}
        firstDayOfWeek={firstDayOfWeek}
        firstDate={firstDate}
        canEdit={canEdit}
        onPressDate={onPressDate}
        onShiftMonth={onShiftMonth}
        onShowThisMonth={onShowThisMonth}
      />
    </Dialog>
  );
}
