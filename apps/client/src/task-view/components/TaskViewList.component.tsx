import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { SearchField } from '../../form/components/SearchField.component';
import { LabelSection } from '../../label/components/LabelSection.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import { allTasksName, type TaskViewListProps } from '../task-view.domain';
import { TaskViewRow } from './TaskViewRow.component';

export function TaskViewList({
  labelViews: { problem, ...labelViews },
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
  const areViewsShown = phase === 'ready' || phase === 'reloading';

  return (
    <View style={styles.picker}>
      <SearchField
        label="Find a view"
        value={find}
        isIconShown={false}
        style={styles.find}
        onChangeText={onFind}
      />
      <View role="group" aria-label="Views">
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
        {phase === 'loading' && (
          <ThemedText variant="muted" style={styles.message}>
            Loading your views…
          </ThemedText>
        )}
        {phase === 'loadFailed' && (
          <View style={styles.failure}>
            <ThemedText variant="error">Could not load your views.</ThemedText>
            <Button title="Try again" onPress={onRetry} />
          </View>
        )}
        {areViewsShown && choices.length === 0 && (
          <ThemedText variant="muted" style={styles.message}>
            {find.trim() === '' ? 'No views yet.' : 'No view matches.'}
          </ThemedText>
        )}
        {areViewsShown &&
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
      {labelKinds.map(kind => (
        <LabelSection
          key={kind}
          {...labelViews}
          kind={kind}
          search={find}
          chosenId={chosenViewId}
          onChoose={onChoose}
        />
      ))}
      {problem !== null && (
        <View style={styles.message}>
          <FormErrorMessage message={problem} />
        </View>
      )}
    </View>
  );
}

const labelKinds = ['category', 'tag'] as const;

const useStyles = themedStyles(colors => ({
  picker: { paddingBottom: 10 },
  find: { marginHorizontal: 15, marginBottom: 6 },
  heading: {
    paddingTop: 12,
    paddingHorizontal: 15,
    paddingBottom: 3,
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
  },
  message: { paddingHorizontal: 15, paddingVertical: 8 },
  failure: { gap: spacing.sm, paddingHorizontal: 15, paddingVertical: 8 },
}));
