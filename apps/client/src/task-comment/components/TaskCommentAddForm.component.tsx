import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { AddImageButton } from '../../task-image/components/AddImageButton.component';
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
  canAddImage,
  imageUpload,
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
      <FormErrorMessage message={canAddImage ? imageUpload.errorMessage : null} />
      <View style={styles.buttons}>
        {canAddImage && (
          <AddImageButton
            isUploading={imageUpload.isUploading}
            isFullWidth
            onPress={imageUpload.chooseImage}
          />
        )}
        <View style={styles.button}>
          <SubmitButton
            title={title}
            busyTitle={ADD_COMMENT_TEXTS.busyTitle}
            variant="secondary"
            isBusy={isSaving}
            disabled={!canAdd || imageUpload.isUploading}
            onPress={onAdd}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.sm },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  button: { flex: 1 },
});
