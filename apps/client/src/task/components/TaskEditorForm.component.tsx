import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorFormProps } from '../task.domain';
import { DueFields } from './DueFields.component';
import { StepList } from './StepList.component';

export function TaskEditorForm({
  title,
  hasChanges,
  titleError,
  errorMessage,
  canEdit,
  isSaving,
  onChangeTitle,
  onSave,
  due,
  dueDateError,
  dueTimeError,
  onChangeDue,
  steps,
  stepsError,
  stepMode,
  selectedKeys,
  stepActions,
}: TaskEditorFormProps) {
  const saveOnShortcut = useSaveShortcut(onSave);

  return (
    <View style={styles.form}>
      <FormField
        label="Title"
        value={title}
        errorMessage={titleError}
        onChangeText={onChangeTitle}
        editable={canEdit}
        onKeyPress={saveOnShortcut}
      />
      <DueFields
        due={due}
        dueDateError={dueDateError}
        dueTimeError={dueTimeError}
        canEdit={canEdit}
        onChangeDue={onChangeDue}
        onSave={onSave}
      />
      <StepList
        steps={steps}
        stepsError={stepsError}
        canEdit={canEdit}
        onSave={onSave}
        isSaving={isSaving}
        stepMode={stepMode}
        selectedKeys={selectedKeys}
        stepActions={stepActions}
      />
      {hasChanges && (
        <ThemedText variant="muted" aria-live="polite">
          Unsaved changes
        </ThemedText>
      )}
      <FormErrorMessage message={errorMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
