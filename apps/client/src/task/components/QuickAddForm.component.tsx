import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { QuickAddActions } from '../../form/components/QuickAddActions.component';
import { QuickAddNameField } from '../../form/components/QuickAddNameField.component';
import { SaveStatus } from '../../form/components/SaveStatus.component';
import type { QuickAddFormProps } from '../quick-add.domain';
import { DueChips } from './DueChips.component';
import { NewTaskStatusChip } from './NewTaskStatusChip.component';
import { PriorityChip } from './PriorityChip.component';

export function QuickAddForm({
  isShown,
  draft,
  titleError,
  dueError,
  saveError,
  isSaving,
  calendarSettings,
  onChangeTitle,
  onChangeStatus,
  onChangePriority,
  onChangeDue,
  onClear,
  onAdd,
  onAddAndOpen,
}: QuickAddFormProps) {
  const canChoose = !isSaving;

  return (
    <View style={styles.form}>
      <QuickAddNameField
        isShown={isShown}
        label="Task title"
        placeholder="Name a task"
        value={draft.title}
        errorMessage={titleError}
        isSaving={isSaving}
        onChangeText={onChangeTitle}
        onClear={onClear}
        onAdd={onAdd}
      />
      <View style={styles.choices}>
        <DueChips
          due={draft.due}
          repeat={draft.repeat}
          canChoose={canChoose}
          calendarSettings={calendarSettings}
          onChangeDue={onChangeDue}
        />
        <NewTaskStatusChip
          status={draft.status}
          canChoose={canChoose}
          onChangeStatus={onChangeStatus}
        />
        <PriorityChip
          priority={draft.priority}
          canChoose={canChoose}
          onChangePriority={onChangePriority}
        />
        <QuickAddActions
          addLabel="Add task"
          canAdd={canChoose && draft.title.trim() !== ''}
          onAdd={onAdd}
          onAddAndOpen={onAddAndOpen}
        />
      </View>
      <FormErrorMessage message={dueError} />
      <SaveStatus
        isSaving={isSaving}
        savingMessage="Adding task…"
        saveError={saveError}
        unconfirmedSave={null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
