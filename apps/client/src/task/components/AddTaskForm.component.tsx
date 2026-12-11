import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { Button } from '../../form/components/Button.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { spacing } from '../../theme/theme.domain';
import type { AddTaskFormProps } from '../task.domain';

export function AddTaskForm({
  title,
  titleError,
  saveError,
  canAddTask,
  isSaving,
  saveUnconfirmed,
  onChangeTitle,
  onSubmitTask,
  onRefreshTasks,
}: AddTaskFormProps) {
  return (
    <View role="form" aria-label="Add a task" style={styles.form}>
      <FormField
        label="Title"
        value={title}
        errorMessage={titleError}
        onChangeText={onChangeTitle}
        editable={canAddTask}
        onSubmitEditing={onSubmitTask}
      />
      <SubmitButton
        title="Add task"
        busyTitle="Adding task…"
        isBusy={isSaving}
        disabled={!canAddTask}
        onPress={onSubmitTask}
      />
      <FormErrorMessage message={saveError} />
      {saveUnconfirmed && (
        <>
          <FormErrorMessage
            message={'The server did not confirm the task. Refresh to check whether it was added.'}
          />
          <Button title="Refresh tasks" onPress={onRefreshTasks} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});
