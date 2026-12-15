import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormField } from '../../form/components/FormField.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { DueDialogProps } from '../due.domain';
import { DueDatePicker } from './DueDatePicker.component';
import { DueTimeField } from './DueTimeField.component';
import { RepeatEndsField } from './RepeatEndsField.component';
import { RepeatField } from './RepeatField.component';

export function DueDialog({
  draft,
  error,
  canEdit,
  calendar,
  time,
  repeat,
  repeatEnds,
  onChangeDraft,
  onSet,
  onDismiss,
}: DueDialogProps) {
  const enterProps = useEnterKey(onSet);

  return (
    <Dialog
      title="Choose the due date"
      isOpen
      isDismissible
      header={<ThemedText variant="label">Due</ThemedText>}
      onClose={onDismiss}
    >
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={styles.cell}>
            <FormField
              label="Date"
              isLabelShown={false}
              placeholder="YYYY-MM-DD"
              value={draft}
              errorMessage={error}
              isRequired={false}
              editable={canEdit}
              autoFocus
              onChangeText={onChangeDraft}
              {...enterProps}
            />
          </View>
          <View style={styles.cell}>
            <DueTimeField {...time} canEdit={canEdit} onSet={onSet} />
          </View>
        </View>
        <DueDatePicker {...calendar} draft={draft} canEdit={canEdit} onPressDate={onChangeDraft} />
        <RepeatField {...repeat} canEdit={canEdit} />
        {repeatEnds !== null && <RepeatEndsField {...repeatEnds} canEdit={canEdit} />}
        <Button title="Set date" variant="primary" disabled={!canEdit} onPress={onSet} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1, minWidth: 0 },
});
