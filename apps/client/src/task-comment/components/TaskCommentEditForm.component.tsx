import { useState } from 'react';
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
  canChange,
  onChangeText,
  onSave,
  onCancel,
}: TaskCommentEditFormProps) {
  const canEdit = canChange && !isSaving;
  const [isCaretAtEnd, setIsCaretAtEnd] = useState(true);
  const end = text.length;

  return (
    <View role="listitem" style={styles.form}>
      <FormField
        label="Comment text"
        isLabelShown={false}
        value={text}
        errorMessage={textError}
        multiline
        editable={canEdit}
        autoFocus
        selection={isCaretAtEnd ? { start: end, end } : undefined}
        onChangeText={changedText => {
          setIsCaretAtEnd(false);
          onChangeText(changedText);
        }}
        onBlur={() => setIsCaretAtEnd(false)}
        onKeyPress={event => {
          if (event.nativeEvent.key === 'Escape' && canEdit) {
            onCancel();
          }
        }}
      />
      <View style={styles.actions}>
        <View style={styles.action}>
          <SubmitButton
            title="Save"
            busyTitle="Saving…"
            isBusy={isSaving}
            disabled={!canChange}
            onPress={onSave}
          />
        </View>
        <View style={styles.action}>
          <Button title="Cancel" disabled={!canEdit} onPress={onCancel} />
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
