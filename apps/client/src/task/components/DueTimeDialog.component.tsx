import { FormField } from '../../form/components/FormField.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { DueDialogProps } from '../task.domain';
import { DueClock } from './DueClock.component';

export function DueTimeDialog({
  due,
  dueTimeError,
  canEdit,
  isOpen,
  shouldFocusField,
  onChangeDue,
  onClose,
}: DueDialogProps) {
  return (
    <Dialog
      title="Choose the due time"
      closeLabel="Close the time picker"
      isOpen={isOpen}
      isDismissible
      header={
        <FormField
          label="Time"
          isLabelShown={false}
          placeholder="HH:MM"
          value={due.time}
          errorMessage={dueTimeError}
          isRequired={false}
          editable={canEdit}
          autoFocus={shouldFocusField}
          onChangeText={time => onChangeDue({ ...due, time })}
        />
      }
      onClose={onClose}
    >
      <DueClock
        time={due.time}
        canEdit={canEdit}
        onChangeTime={time => onChangeDue({ ...due, time })}
        onChooseTime={time => {
          onClose();
          onChangeDue({ ...due, time });
        }}
      />
    </Dialog>
  );
}
