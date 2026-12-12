import type { RoutineEditorRejection } from '@run-my-day/core/routine-editor';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { SaveControls } from '../../form/components/SaveControls.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { Card } from '../../layout/components/Card.component';
import { LeaveConfirmation } from '../../layout/components/LeaveConfirmation.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useRoutineEditor } from '../hooks/use-routine-editor.hook';
import type { RoutineEditorScreenProps } from '../routine.domain';
import { EntryList } from './EntryList.component';

const rejectionMessages: Record<RoutineEditorRejection, string> = {
  invalidName: 'The server rejected this name. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to edit this routine.',
  forbidden: 'You do not have permission to edit this routine.',
  notFound: 'This routine could not be found.',
  entryMissing: 'A task or routine in this routine was deleted. Remove it and save again.',
  containsItself:
    'A routine in this routine was changed elsewhere and now contains this routine. ' +
    'Remove that routine and save again.',
};

export function RoutineEditorScreen({ id, onDone }: RoutineEditorScreenProps) {
  const {
    state,
    hasChanges,
    retryLoad,
    changeName,
    addEntry,
    moveEntry,
    removeEntry,
    saveRoutine,
    requestLeave,
    cancelLeave,
    discardChanges,
  } = useRoutineEditor(id, onDone);
  const saveOnShortcut = useSaveShortcut(saveRoutine);
  const { phase, name, entries, tasks, routines, nameError, entriesError } = state;
  const { rejection, isSaveUnconfirmed } = state;

  if (phase === 'loading') {
    return <ThemedText aria-live="polite">Loading your routine…</ThemedText>;
  }

  if (phase === 'loadFailed') {
    return (
      <View style={styles.failure}>
        <FormErrorMessage
          message={
            rejection === null ? 'Your routine could not be loaded.' : rejectionMessages[rejection]
          }
        />
        {rejection === null && <Button title="Try again" onPress={retryLoad} />}
        <Button title="Back to routines" onPress={onDone} />
      </View>
    );
  }

  if (phase === 'done') {
    return null;
  }

  const isSaving = phase === 'saving';
  const isLeaveOpen = phase === 'confirmingLeave';
  const canEdit = !isSaving && !isLeaveOpen;
  const errorMessage = entriesError ?? toErrorMessage(rejection, isSaveUnconfirmed);

  return (
    <Card role="form" aria-label="Edit routine">
      <FormField
        label="Name"
        value={name}
        errorMessage={nameError}
        onChangeText={changeName}
        editable={canEdit}
        onKeyPress={saveOnShortcut}
      />
      <EntryList
        entries={entries}
        tasks={tasks}
        routines={routines}
        canEdit={canEdit}
        onAddEntry={addEntry}
        onMoveEntry={moveEntry}
        onRemoveEntry={removeEntry}
      />
      <SaveControls
        hasChanges={hasChanges}
        errorMessage={errorMessage}
        canEdit={canEdit}
        isSaving={isSaving}
        onSave={saveRoutine}
      />
      <Button title="Back to routines" disabled={!canEdit} onPress={requestLeave} />
      <LeaveConfirmation
        isOpen={isLeaveOpen}
        canSave
        onSave={saveRoutine}
        onDiscard={discardChanges}
        onCancel={cancelLeave}
      />
    </Card>
  );
}

function toErrorMessage(
  rejection: RoutineEditorRejection | null,
  isSaveUnconfirmed: boolean
): string | null {
  if (rejection !== null) {
    return rejectionMessages[rejection];
  }

  if (!isSaveUnconfirmed) {
    return null;
  }

  return 'The server did not confirm your changes. Save again to make sure they are kept.';
}

const styles = StyleSheet.create({
  failure: { gap: spacing.md },
});
