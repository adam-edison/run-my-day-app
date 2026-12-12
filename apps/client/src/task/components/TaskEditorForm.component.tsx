import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { useNewLineSaveShortcut, useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { TaskEditorFormProps } from '../task.domain';
import { DueFields } from './DueFields.component';
import { RepeatFields } from './RepeatFields.component';
import { PriorityChoice } from './PriorityChoice.component';
import { FormattedNotes } from './FormattedNotes.component';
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
  due,
  dueDateError,
  dueTimeError,
  onChangeDue,
  repeat,
  repeatError,
  repeatEndsError,
  onChangeRepeat,
  status,
  onChangeStatus,
  priority,
  onChangePriority,
  notes,
  notesError,
  onChangeNotes,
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
  const saveNotesOnShortcut = useNewLineSaveShortcut(onSave);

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
      <DueFields
        due={due}
        dueDateError={dueDateError}
        dueTimeError={dueTimeError}
        canEdit={canEdit}
        onChangeDue={onChangeDue}
        onSave={onSave}
      />
      <RepeatFields
        repeat={repeat}
        repeatError={repeatError}
        repeatEndsError={repeatEndsError}
        canEdit={canEdit}
        onChangeRepeat={onChangeRepeat}
        onSave={onSave}
      />
      <FormField
        label="Notes"
        placeholder="Write notes in Markdown"
        value={notes}
        errorMessage={notesError}
        isRequired={false}
        multiline
        onChangeText={onChangeNotes}
        editable={canEdit}
        onKeyPress={saveNotesOnShortcut}
      />
      {notes.trim() !== '' && <FormattedNotes notes={notes} />}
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
