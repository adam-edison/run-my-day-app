import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { spacing } from '../../theme/theme.domain';
import { ADD_COMMENT_TEXTS, UNCONFIRMED_COMMENT_MESSAGE } from '../task-comment.messages';
import type { TaskCommentAddFormProps } from '../task-comment.domain';

export function TaskCommentAddForm({
  text,
  textError,
  saveError,
  canAdd,
  isSaving,
  isUnconfirmed,
  onChangeText,
  onAdd,
}: TaskCommentAddFormProps) {
  const title = isUnconfirmed ? ADD_COMMENT_TEXTS.retryTitle : ADD_COMMENT_TEXTS.addTitle;

  return (
    <View role="form" aria-label={ADD_COMMENT_TEXTS.formLabel} style={styles.form}>
      <FormField
        label={ADD_COMMENT_TEXTS.fieldLabel}
        isLabelShown={false}
        placeholder={ADD_COMMENT_TEXTS.placeholder}
        value={text}
        errorMessage={textError}
        multiline
        editable={canAdd}
        focusable={canAdd}
        aria-busy={isSaving}
        onChangeText={onChangeText}
      />
      <FormErrorMessage message={saveError} />
      {isUnconfirmed && <FormErrorMessage message={UNCONFIRMED_COMMENT_MESSAGE} />}
      <SubmitButton
        title={title}
        busyTitle={ADD_COMMENT_TEXTS.busyTitle}
        variant="secondary"
        isBusy={isSaving}
        disabled={!canAdd}
        onPress={onAdd}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.sm },
});
