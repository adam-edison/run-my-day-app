import Plus from 'lucide-react-native/icons/plus';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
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
  const colors = useThemeColors();

  return (
    <View role="form" aria-label="Add a task" style={styles.form}>
      <FormField
        label="Task title"
        isLabelShown={false}
        placeholder="Add a task, press Enter"
        leading={
          <Plus
            size={18}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        }
        value={title}
        errorMessage={titleError}
        onChangeText={onChangeTitle}
        editable={canAddTask}
        aria-busy={isSaving}
        onSubmitEditing={onSubmitTask}
      />
      {isSaving && (
        <ThemedText aria-live="polite" variant="muted">
          Adding task…
        </ThemedText>
      )}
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
