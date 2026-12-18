import { ScrollView, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { SearchField } from '../../form/components/SearchField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import { allTasksName, type TaskViewListProps } from '../task-view.domain';
import { TaskViewRow } from './TaskViewRow.component';

export function TaskViewList({
  phase,
  allTasksCount,
  builtInChoices,
  choices,
  chosenViewId,
  focusReturnViewId,
  find,
  onFind,
  onChoose,
  onRename,
  onDelete,
  onFocusReturned,
  onRetry,
}: TaskViewListProps) {
  const styles = useStyles();

  return (
    <View style={styles.picker}>
      <SearchField label="Find a view" value={find} onChangeText={onFind} />
      <ScrollView style={styles.scroll}>
        <View role="group" aria-label="Views" style={styles.list}>
          <TaskViewRow
            name={allTasksName}
            count={allTasksCount}
            isChosen={chosenViewId === null}
            onPress={() => onChoose(null)}
          />
          {builtInChoices.map(choice => (
            <TaskViewRow
              key={choice.id}
              name={choice.name}
              count={choice.count}
              isChosen={choice.id === chosenViewId}
              onPress={() => onChoose(choice.id)}
            />
          ))}
          <ThemedText style={styles.heading}>Views</ThemedText>
          {phase === 'loading' && <ThemedText variant="muted">Loading your views…</ThemedText>}
          {phase === 'loadFailed' && (
            <View style={styles.failure}>
              <ThemedText variant="error">Could not load your views.</ThemedText>
              <Button title="Try again" onPress={onRetry} />
            </View>
          )}
          {phase === 'ready' && choices.length === 0 && (
            <ThemedText variant="muted">
              {find.trim() === '' ? 'No views yet.' : 'No view matches.'}
            </ThemedText>
          )}
          {phase === 'ready' &&
            choices.map(choice => (
              <TaskViewRow
                key={choice.id}
                name={choice.name}
                count={choice.count}
                isChosen={choice.id === chosenViewId}
                isFocusReturned={choice.id === focusReturnViewId}
                onPress={() => onChoose(choice.id)}
                onRename={() => onRename(choice.id)}
                onDelete={() => onDelete(choice.id)}
                onFocusReturned={onFocusReturned}
              />
            ))}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  picker: { flexShrink: 1, gap: spacing.xs },
  scroll: { flexShrink: 1 },
  list: { gap: spacing.xs },
  heading: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  failure: { gap: spacing.sm, paddingHorizontal: spacing.md },
}));
