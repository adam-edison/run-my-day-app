import { StyleSheet, View } from 'react-native';

import { useRecordedRefusalMessage } from '../../device-data/hooks/use-recorded-refusal-message.hook';
import { Button } from '../../form/components/Button.component';
import { EditorConfirmations } from '../../form/components/EditorConfirmations.component';
import { EditorHeaderActions } from '../../form/components/EditorHeaderActions.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { useSaveStatusText } from '../../form/hooks/use-save-status-text.hook';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useRoutineEditor } from '../hooks/use-routine-editor.hook';
import type { RoutineEditorScreenProps } from '../routine.domain';
import { ROUTINE_EDITOR_ERRORS, toRoutineEditorError, toTaskAddError } from '../routine.messages';
import { AddEntryForm } from './AddEntryForm.component';
import { EntryList } from './EntryList.component';

export function RoutineEditorScreen({ id, onDone }: RoutineEditorScreenProps) {
  const editor = useRoutineEditor(id, onDone);
  const { state } = editor;
  const { phase, saveStatus, rejection } = state;
  const saveStatusText = useSaveStatusText(saveStatus);
  const recordedRefusal = useRecordedRefusalMessage(id, ROUTINE_EDITOR_ERRORS);
  const header = (
    <EditorHeaderActions
      phase={phase}
      backLabel="Back to routines"
      deleteLabel="Delete routine"
      onLeave={editor.requestLeave}
      onClose={onDone}
      onDelete={editor.requestDelete}
    />
  );

  if (phase === 'loading') {
    return (
      <>
        {header}
        <ThemedText aria-live="polite">Loading your routine…</ThemedText>
      </>
    );
  }

  if (phase === 'loadFailed') {
    return (
      <View style={styles.form}>
        {header}
        <FormErrorMessage
          message={toRoutineEditorError(rejection, false) ?? 'Your routine could not be loaded.'}
        />
        {rejection === null && <Button title="Try again" onPress={editor.retryLoad} />}
      </View>
    );
  }

  if (phase === 'done') {
    return null;
  }

  const canEdit = phase === 'ready';

  return (
    <Card role="form" aria-label="Edit routine">
      {header}
      <View style={styles.form}>
        <ThemedText variant="muted" aria-live="polite">
          {saveStatusText}
        </ThemedText>
        <FormField
          label="Name"
          value={state.name}
          errorMessage={state.nameError}
          onChangeText={editor.changeName}
          editable={canEdit}
        />
        <EntryList
          entries={editor.entryItems}
          entriesError={state.entriesError}
          canEdit={canEdit}
          entryMode={state.entryMode}
          selectedKeys={state.selectedKeys}
          entryActions={editor.entryActions}
        />
        <AddEntryForm
          title={editor.taskTitle}
          titleError={state.taskTitleError}
          saveError={toTaskAddError(state.taskAddProblem)}
          matches={editor.matches}
          canAdd={canEdit}
          isAdding={state.isAddingTask}
          onChangeTitle={editor.changeTaskTitle}
          onChooseEntry={editor.chooseEntry}
          onSubmitTitle={editor.submitTaskTitle}
          onFocusField={editor.entryActions.stopSelecting}
        />
        <FormErrorMessage
          message={toRoutineEditorError(rejection, state.isDeleteUnconfirmed) ?? recordedRefusal}
        />
      </View>
      <EditorConfirmations
        deleteTitle="Delete this routine?"
        phase={phase}
        onConfirmDelete={editor.confirmDelete}
        onCancelDelete={editor.cancelDelete}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
