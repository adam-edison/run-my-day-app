import { StyleSheet, View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { SaveControls } from '../../form/components/SaveControls.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorFormProps } from '../task.domain';
import { PriorityChoice } from './PriorityChoice.component';
import { StatusChoice } from './StatusChoice.component';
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
  status,
  onChangeStatus,
  priority,
  onChangePriority,
  steps,
  stepsError,
  onAddStep,
  onRenameStep,
  onChangeStepEstimate,
  onMoveStep,
  onDeleteStep,
  onPasteSteps,
  onMarkStepDone,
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
      <StatusChoice status={status} canEdit={canEdit} onChangeStatus={onChangeStatus} />
      <PriorityChoice priority={priority} canEdit={canEdit} onChangePriority={onChangePriority} />
      <StepList
        steps={steps}
        stepsError={stepsError}
        canEdit={canEdit}
        onAddStep={onAddStep}
        onRenameStep={onRenameStep}
        onSave={onSave}
        onChangeStepEstimate={onChangeStepEstimate}
        onMoveStep={onMoveStep}
        onDeleteStep={onDeleteStep}
        onPasteSteps={onPasteSteps}
        onMarkStepDone={onMarkStepDone}
      />
      <SaveControls
        hasChanges={hasChanges}
        errorMessage={errorMessage}
        canEdit={canEdit}
        isSaving={isSaving}
        onSave={onSave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
