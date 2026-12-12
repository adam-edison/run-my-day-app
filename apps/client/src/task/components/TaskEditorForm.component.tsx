import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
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
  groups,
  stepsError,
  onAddStep,
  onRenameStep,
  onChangeStepEstimate,
  onChangeStepLoopCount,
  onMoveStep,
  onDeleteStep,
  onPasteSteps,
  onMarkStepDone,
  onGroupSteps,
  onRenameGroup,
  onChangeGroupLoopCount,
  onUngroup,
  onDropStep,
  onMoveGroup,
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
        groups={groups}
        stepsError={stepsError}
        canEdit={canEdit}
        onAddStep={onAddStep}
        onRenameStep={onRenameStep}
        onSave={onSave}
        onChangeStepEstimate={onChangeStepEstimate}
        onChangeStepLoopCount={onChangeStepLoopCount}
        onMoveStep={onMoveStep}
        onDeleteStep={onDeleteStep}
        onPasteSteps={onPasteSteps}
        onMarkStepDone={onMarkStepDone}
        onGroupSteps={onGroupSteps}
        onRenameGroup={onRenameGroup}
        onChangeGroupLoopCount={onChangeGroupLoopCount}
        onUngroup={onUngroup}
        onDropStep={onDropStep}
        onMoveGroup={onMoveGroup}
      />
      <SubmitButton
        title="Save"
        busyTitle="Saving…"
        isBusy={isSaving}
        disabled={!canEdit}
        onPress={onSave}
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
