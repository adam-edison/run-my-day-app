import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorFormProps } from '../task.domain';
import { StepList } from './StepList.component';

export function TaskEditorForm({
  title,
  titleError,
  errorMessage,
  canEdit,
  isSaving,
  onChangeTitle,
  onSave,
  steps,
  stepsError,
  onAddStep,
  onRenameStep,
  onMoveStep,
  onDeleteStep,
}: TaskEditorFormProps) {
  return (
    <View style={styles.form}>
      <FormField
        label="Title"
        value={title}
        errorMessage={titleError}
        onChangeText={onChangeTitle}
        editable={canEdit}
        onSubmitEditing={onSave}
      />
      <StepList
        steps={steps}
        stepsError={stepsError}
        canEdit={canEdit}
        onAddStep={onAddStep}
        onRenameStep={onRenameStep}
        onMoveStep={onMoveStep}
        onDeleteStep={onDeleteStep}
      />
      <SubmitButton
        title="Save"
        busyTitle="Saving…"
        isBusy={isSaving}
        disabled={!canEdit}
        onPress={onSave}
      />
      <FormErrorMessage message={errorMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
