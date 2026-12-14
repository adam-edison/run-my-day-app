import { FormField } from '../../form/components/FormField.component';
import { Dialog } from '../../layout/components/Dialog.component';
import type { DueDialogProps } from '../task.domain';
import { DueDatePanel } from './DueDatePanel.component';

export function DueDateDialog({ isOpen, shouldFocusField, onClose, ...props }: DueDialogProps) {
  const { due, dueDateError, canEdit, onChangeDue } = props;

  return (
    <Dialog
      title="Choose the due date"
      closeLabel="Close the date picker"
      isOpen={isOpen}
      isDismissible
      header={
        <FormField
          label="Date"
          isLabelShown={false}
          placeholder="YYYY-MM-DD"
          value={due.date}
          errorMessage={dueDateError}
          isRequired={false}
          editable={canEdit}
          autoFocus={shouldFocusField}
          onChangeText={date => onChangeDue({ ...due, date })}
        />
      }
      onClose={onClose}
    >
      <DueDatePanel {...props} />
    </Dialog>
  );
}
