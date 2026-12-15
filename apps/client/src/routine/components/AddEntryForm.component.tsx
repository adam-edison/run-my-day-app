import { toTaskSummaryText } from '@run-my-day/core/routine';
import { Pressable, View } from 'react-native';

import { AddForm } from '../../form/components/AddForm.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import { ADD_TASK_TEXTS } from '../../task/task.messages';
import type { AddEntryFormProps } from '../routine.domain';

export function AddEntryForm({
  title,
  titleError,
  saveError,
  matchingTasks,
  canAdd,
  isAdding,
  onChangeTitle,
  onChooseTask,
  onSubmitTitle,
}: AddEntryFormProps) {
  const styles = useStyles();

  return (
    <View style={styles.form}>
      <AddForm
        texts={ADD_TASK_TEXTS}
        value={title}
        fieldError={titleError}
        saveError={saveError}
        canAdd={canAdd && !isAdding}
        isSaving={isAdding}
        unconfirmedSave={null}
        onChangeValue={onChangeTitle}
        onSubmit={onSubmitTitle}
      />
      {matchingTasks.length > 0 && (
        <View role="list" aria-label="Matching tasks" style={styles.suggestions}>
          {matchingTasks.map(task => (
            <Pressable
              key={task.id}
              role="button"
              aria-label={`Add ${task.title}`}
              disabled={!canAdd || isAdding}
              style={styles.suggestion}
              onPress={() => onChooseTask(task)}
            >
              <ThemedText style={styles.title}>{task.title}</ThemedText>
              <ThemedText variant="muted" style={styles.summary}>
                {toTaskSummaryText(task.steps)}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  form: { gap: spacing.sm },
  suggestions: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
    overflow: 'hidden',
  },
  suggestion: {
    justifyContent: 'center',
    minHeight: rowMinHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  summary: { fontSize: fontSize.caption },
}));
