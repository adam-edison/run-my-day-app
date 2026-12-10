import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../form/FormErrorMessage.component';
import { FormField } from '../form/FormField.component';
import { SubmitButton } from '../form/SubmitButton.component';
import type { AddTaskFormProps } from './task.domain';

export function AddTaskForm({
  state,
  onChangeTitle,
  onSubmitTask,
  onRefreshTasks,
}: AddTaskFormProps) {
  const canAddTask = state.phase === 'ready';
  const saveUnconfirmed = state.phase === 'saveUnconfirmed';

  return (
    <View role="form" aria-label="Add a task" style={styles.form}>
      <View style={styles.field}>
        <FormField
          label="Title"
          value={state.title}
          onChangeText={onChangeTitle}
          editable={canAddTask}
          onSubmitEditing={onSubmitTask}
        />
        <FormErrorMessage message={state.titleError} />
      </View>
      <SubmitButton
        title="Add task"
        busyTitle="Adding task…"
        isBusy={state.phase === 'saving'}
        disabled={!canAddTask}
        onPress={onSubmitTask}
      />
      {saveUnconfirmed && (
        <>
          <FormErrorMessage message="The server did not confirm the task. Refresh your tasks to check whether it was added." />
          <SubmitButton
            title="Refresh tasks"
            busyTitle="Loading your tasks…"
            isBusy={false}
            onPress={onRefreshTasks}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  field: { gap: 4 },
});
