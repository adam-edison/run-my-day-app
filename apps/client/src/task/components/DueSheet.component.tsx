import { Sheet } from '../../layout/components/Sheet.component';
import { useUserToday } from '../hooks/use-user-today.hook';
import type { DueSheetProps } from '../task.domain';
import { DuePicker } from './DuePicker.component';
import { DueClock } from './DueClock.component';

export function DueSheet({ openPicker, anchorRef, onClose, ...props }: DueSheetProps) {
  const { due, canEdit, onChangeDue } = props;
  const userToday = useUserToday();

  if (openPicker === 'date') {
    return (
      <Sheet
        title="Date"
        closeLabel="Close the date picker"
        anchorRef={anchorRef}
        onClose={onClose}
      >
        <DuePicker {...props} dueDate={due.date} userToday={userToday} />
      </Sheet>
    );
  }

  return (
    <Sheet title="Time" closeLabel="Close the time picker" anchorRef={anchorRef} onClose={onClose}>
      <DueClock
        time={due.time}
        canEdit={canEdit}
        onChangeTime={time => onChangeDue({ ...due, time })}
        onChooseTime={time => {
          onClose();
          onChangeDue({ ...due, time });
        }}
      />
    </Sheet>
  );
}
