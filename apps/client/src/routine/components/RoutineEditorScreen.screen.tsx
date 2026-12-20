import type { RoutineEditorState } from '@run-my-day/core/routine-editor';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { EditorConfirmations } from '../../form/components/EditorConfirmations.component';
import { EditorHeaderActions } from '../../form/components/EditorHeaderActions.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { useSaveStatusText } from '../../form/hooks/use-save-status-text.hook';
import { Card } from '../../layout/components/Card.component';
import { useScreenSaveStatus } from '../../layout/hooks/use-screen-save-status.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useRoutineEditor } from '../hooks/use-routine-editor.hook';
import type { RoutineEditorScreenProps } from '../routine.domain';
import { toCreatedTaskError, toRoutineEditorError, toTaskAddError } from '../routine.messages';
import { AddEntryForm } from './AddEntryForm.component';
import { EntryList } from './EntryList.component';

export function RoutineEditorScreen({ id, onDone }: RoutineEditorScreenProps) {
  const editor = useRoutineEditor(id, onDone);
  const { state } = editor;
  const { phase, saveStatus, rejection } = state;
  const saveStatusText = useSaveStatusText(saveStatus);
  useScreenTitle(state.name);
  useScreenSaveStatus(saveStatus);
  const header = (
    <EditorHeaderActions
      phase={phase}
      backLabel="Back to routines"
      archiveLabel={state.isArchived ? 'Restore routine' : 'Archive routine'}
      isArchived={state.isArchived}
      canArchive
      onLeave={editor.requestLeave}
      onClose={onDone}
      onArchive={state.isArchived ? editor.restore : editor.requestArchive}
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
          message={toRoutineEditorError(rejection, null) ?? 'Your routine could not be loaded.'}
        />
        {rejection === null && <Button title="Try again" onPress={editor.retryLoad} />}
      </View>
    );
  }

  if (phase === 'done') {
    return null;
  }

  const canEdit = phase === 'ready' && !state.isArchived;
  const errors = toShownErrors(state, editor.isPickerOpen);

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
          undoControls={editor.undoControls}
          entries={editor.entryItems}
          entriesError={errors.entries}
          canEdit={canEdit}
          entryMode={state.entryMode}
          selectedKeys={state.selectedKeys}
          entryActions={editor.entryActions}
        />
        {!state.isArchived && (
          <AddEntryForm
            routineName={state.name}
            title={editor.taskTitle}
            titleError={state.taskTitleError}
            saveError={toTaskAddError(state.taskAddProblem)}
            editorError={errors.picker}
            matches={editor.matches}
            canAdd={canEdit}
            isAdding={state.isAddingTask}
            onChangeTitle={editor.changeTaskTitle}
            onChooseEntry={editor.chooseEntry}
            onSubmitTitle={editor.submitTaskTitle}
            isPickerOpen={editor.isPickerOpen}
            onOpenPicker={editor.openPicker}
            onClosePicker={editor.closePicker}
          />
        )}
        <FormErrorMessage message={errors.screen} />
        <FormErrorMessage message={errors.createdTask} />
      </View>
      <EditorConfirmations
        archiveTitle="Archive this routine?"
        phase={phase}
        onConfirmArchive={editor.confirmArchive}
        onCancelArchive={editor.cancelArchive}
        onLeave={editor.leaveWithoutChange}
        onCancelLeave={editor.cancelLeave}
      />
    </Card>
  );
}

function toShownErrors(state: RoutineEditorState, isPickerOpen: boolean) {
  const screenError = toRoutineEditorError(state.rejection, state.unconfirmedChange);
  if (isPickerOpen) {
    return {
      entries: null,
      screen: null,
      createdTask: null,
      picker: state.entriesError ?? screenError,
    };
  }

  return {
    entries: state.entriesError,
    screen: screenError,
    createdTask: toCreatedTaskError(state.createdTaskProblem),
    picker: null,
  };
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
