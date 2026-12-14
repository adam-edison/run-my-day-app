import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormField } from '../../form/components/FormField.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { type DueDialogProps, dueFieldTexts } from '../due.domain';
import { DueDatePicker } from './DueDatePicker.component';

export function DueDialog({
  field,
  draft,
  error,
  canEdit,
  calendar,
  onChangeDraft,
  onSet,
  onDismiss,
}: DueDialogProps) {
  const texts = dueFieldTexts[field];
  const enterProps = useEnterKey(onSet);

  return (
    <Dialog
      title={texts.dialogTitle}
      isOpen
      isDismissible
      header={<ThemedText variant="label">{texts.label}</ThemedText>}
      onClose={onDismiss}
    >
      <View style={styles.body}>
        <FormField
          label={texts.dialogFieldLabel}
          isLabelShown={false}
          placeholder={texts.placeholder}
          value={draft}
          errorMessage={error}
          isRequired={false}
          editable={canEdit}
          autoFocus
          onChangeText={onChangeDraft}
          {...enterProps}
        />
        {field === 'date' && (
          <DueDatePicker
            {...calendar}
            draft={draft}
            canEdit={canEdit}
            onPressDate={onChangeDraft}
          />
        )}
        <Button title={texts.setTitle} variant="primary" disabled={!canEdit} onPress={onSet} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
});
