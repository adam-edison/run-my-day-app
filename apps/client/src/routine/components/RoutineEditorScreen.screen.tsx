import { StyleSheet, View } from 'react-native';

import { SAVE_STATUS_TEXTS, UNSAVED_REASONS } from '../../form/autosave.messages';
import { Button } from '../../form/components/Button.component';
import { LeaveConfirmation } from '../../form/components/LeaveConfirmation.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { Card } from '../../layout/components/Card.component';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useRoutineEditor } from '../hooks/use-routine-editor.hook';
import type { RoutineEditorScreenProps } from '../routine.domain';
import { toRoutineEditorError, toTaskAddError } from '../routine.messages';
import { AddEntryForm } from './AddEntryForm.component';
import { EntryList } from './EntryList.component';
import { RoutineEditorHeaderActions } from './RoutineEditorHeaderActions.component';

export function RoutineEditorScreen({ id, onDone }: RoutineEditorScreenProps) {
  const editor = useRoutineEditor(id, onDone);
  const { state } = editor;
  const { phase, saveStatus, rejection } = state;
  const header = (
    <RoutineEditorHeaderActions phase={phase} onLeave={editor.requestLeave} onClose={onDone} />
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
          message={toRoutineEditorError(rejection) ?? 'Your routine could not be loaded.'}
        />
        {rejection === null && <Button title="Try again" onPress={editor.retryLoad} />}
      </View>
    );
  }

  if (phase === 'done') {
    return null;
  }

  const isLeaveOpen = phase === 'confirmingLeave';
  const canEdit = !isLeaveOpen;

  return (
    <Card role="form" aria-label="Edit routine">
      {header}
      <View style={styles.form}>
        <ThemedText variant="muted" aria-live="polite">
          {SAVE_STATUS_TEXTS[saveStatus]}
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
        <FormErrorMessage message={toRoutineEditorError(rejection, state.cycle)} />
      </View>
      <LeaveConfirmation
        isOpen={isLeaveOpen}
        reason={UNSAVED_REASONS[saveStatus]}
        onLeave={editor.leaveWithoutChange}
        onCancel={editor.cancelLeave}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
