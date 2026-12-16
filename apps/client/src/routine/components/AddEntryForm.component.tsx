import { toRoutineStepSummaryText } from '@run-my-day/core/routine';
import type { EntryContent } from '@run-my-day/core/routine-editor';
import { toTaskSummaryText } from '@run-my-day/core/task';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AddForm } from '../../form/components/AddForm.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import { ADD_TASK_TEXTS } from '../../task/task.messages';
import { useMatchHighlight } from '../hooks/use-match-highlight.hook';
import type { AddEntryFormProps } from '../routine.domain';
import { RoutineIcon } from './RoutineIcon.component';

const LIST_ID = 'matching-entries';
const listboxRole: object = { role: 'listbox' };

export function AddEntryForm({
  title,
  titleError,
  saveError,
  matches,
  canAdd,
  isAdding,
  onChangeTitle,
  onChooseEntry,
  onSubmitTitle,
  onFocusField,
}: AddEntryFormProps) {
  const styles = useStyles();
  const highlight = useMatchHighlight({ matches, onChooseEntry, onSubmitTitle });
  const { shownMatches, highlightedMatch } = highlight;
  const isOpen = shownMatches.length > 0;
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const highlightedId = highlightedMatch && toOption(highlightedMatch).id;
  const comboboxAria: object = {
    'aria-controls': isOpen ? LIST_ID : undefined,
    'aria-activedescendant': highlightedId,
  };

  useEffect(() => {
    if (highlightedId !== undefined && Platform.OS === 'web') {
      globalThis.document.getElementById(highlightedId)?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedId]);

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
        <View
          {...listboxRole}
          nativeID={LIST_ID}
          aria-label="Matching tasks and routines"
          style={styles.list}
        >
          {shownMatches.map(match => {
            const option = toOption(match);
            return (
              <Pressable
                key={option.id}
                role="option"
                nativeID={option.id}
                aria-label={`Add ${option.name}`}
                aria-selected={match === highlightedMatch}
                disabled={!canAdd || isAdding}
                style={StyleSheet.flatten([
                  styles.option,
                  (option.id === hoveredId || match === highlightedMatch) && styles.highlighted,
                ])}
                onHoverIn={() => setHoveredId(option.id)}
                onHoverOut={() => setHoveredId(null)}
                onPress={() => onChooseEntry(match)}
              >
                {'routine' in match && <RoutineIcon />}
                <View style={styles.optionText}>
                  <ThemedText numberOfLines={1} style={styles.title}>
                    {option.name}
                  </ThemedText>
                  <ThemedText numberOfLines={1} variant="muted" style={styles.summary}>
                    {option.caption}
                  </ThemedText>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

function toOption(match: EntryContent) {
  if ('task' in match) {
    const { id, title, steps } = match.task;
    return { id: `matching-task-${id}`, name: title, caption: toTaskSummaryText(steps) };
  }

  const { id, name, entries } = match.routine;
  const caption = `Routine · ${toRoutineStepSummaryText(entries)}`;
  return { id: `matching-routine-${id}`, name, caption };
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: rowMinHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  highlighted: { backgroundColor: colors.highlight },
  optionText: { flex: 1 },
  title: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  summary: { fontSize: fontSize.caption },
}));
