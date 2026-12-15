import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskCommentEditFormProps } from '../task-comment.domain';

export function TaskCommentEditForm({
  text,
  textError,
  isSaving,
  onChangeText,
  onSave,
  onCancel,
}: TaskCommentEditFormProps) {
  return (
    <View role="listitem" style={styles.form}>
      <FormField
        label="Edit comment"
        isLabelShown={false}
        value={text}
        errorMessage={textError}
        editable={!isSaving}
        autoFocus
        onChangeText={onChangeText}
        onSubmitEditing={onSave}
      />
      <View style={styles.actions}>
        <View style={styles.action}>
          <SubmitButton
            title="Save comment"
            busyTitle="Saving…"
            isBusy={isSaving}
            onPress={onSave}
          />
        </View>
        <View style={styles.action}>
          <Button title="Cancel" disabled={isSaving} onPress={onCancel} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
