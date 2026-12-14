import { StyleSheet, View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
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
      header={<ThemedText variant="label">Due date</ThemedText>}
      onClose={onClose}
    >
      <View style={styles.body}>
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
        <DueDatePanel {...props} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
});
