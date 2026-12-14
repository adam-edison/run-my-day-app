import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormField } from '../../form/components/FormField.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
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
  const [draftTime, setDraftTime] = useState(due.time);

  return (
    <Dialog
      title="Choose the due time"
      closeLabel="Close the time picker"
      isOpen={isOpen}
      isDismissible
      header={<ThemedText variant="label">Due time</ThemedText>}
      onClose={onClose}
    >
      <View style={styles.body}>
        <FormField
          label="Time"
          isLabelShown={false}
          placeholder="HH:MM"
          value={draftTime}
          errorMessage={draftTime === due.time ? dueTimeError : null}
          isRequired={false}
          editable={canEdit}
          autoFocus={shouldFocusField}
          onChangeText={setDraftTime}
        />
        <DueClock time={draftTime} canEdit={canEdit} onChangeTime={setDraftTime} />
        <Button
          title="Set time"
          variant="primary"
          disabled={!canEdit}
          onPress={() => {
            onClose();
            onChangeDue({ ...due, time: draftTime });
          }}
        />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
});
