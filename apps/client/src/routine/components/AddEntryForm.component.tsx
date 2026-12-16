import { toTaskSummaryText } from '@run-my-day/core/task';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AddForm } from '../../form/components/AddForm.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import { ADD_TASK_TEXTS } from '../../task/task.messages';
import { useMatchHighlight } from '../hooks/use-match-highlight.hook';
import type { AddEntryFormProps } from '../routine.domain';

const LIST_ID = 'matching-tasks';
const listboxRole: object = { role: 'listbox' };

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
  onFocusField,
}: AddEntryFormProps) {
  const styles = useStyles();
  const highlight = useMatchHighlight({ matchingTasks, onChooseTask, onSubmitTitle });
  const { shownTasks, highlightedTask } = highlight;
  const isOpen = shownTasks.length > 0;
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const comboboxAria: object = {
    'aria-controls': isOpen ? LIST_ID : undefined,
    'aria-activedescendant': highlightedTask && toOptionId(highlightedTask.id),
  };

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
        fieldProps={{
          ...comboboxAria,
          role: 'combobox',
          'aria-expanded': isOpen,
          onKeyPress: highlight.onKeyPress,
          onFocus: onFocusField,
        }}
        onChangeValue={value => {
          highlight.reset();
          onChangeTitle(value);
        }}
        onSubmit={highlight.submit}
      />
      {isOpen && (
        <View {...listboxRole} nativeID={LIST_ID} aria-label="Matching tasks" style={styles.list}>
          {shownTasks.map(task => (
            <Pressable
              key={task.id}
              role="option"
              nativeID={toOptionId(task.id)}
              aria-label={`Add ${task.title}`}
              aria-selected={task === highlightedTask}
              disabled={!canAdd || isAdding}
              style={StyleSheet.flatten([
                styles.option,
                (task.id === hoveredTaskId || task === highlightedTask) && styles.highlighted,
              ])}
              onHoverIn={() => setHoveredTaskId(task.id)}
              onHoverOut={() => setHoveredTaskId(null)}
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

function toOptionId(taskId: string): string {
  return `matching-task-${taskId}`;
}

const useStyles = themedStyles(colors => ({
  form: { gap: spacing.sm },
  list: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
    overflow: 'hidden',
  },
  option: {
    justifyContent: 'center',
    minHeight: rowMinHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  highlighted: { backgroundColor: colors.highlight },
  title: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  summary: { fontSize: fontSize.caption },
}));
