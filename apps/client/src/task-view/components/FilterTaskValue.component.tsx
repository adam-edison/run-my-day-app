import { View } from 'react-native';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { FilterTaskValueProps } from '../task-view.domain';
import { ToggleChoices } from '../../list-query/components/ToggleChoices.component';

export function FilterTaskValue({ condition, tasks, onChange }: FilterTaskValueProps) {
  const styles = useStyles();
  const chosenIds = Array.isArray(condition.value) ? condition.value : [];
  const choices = tasks.map(task => ({ value: task.id, label: task.title }));
  const chosenChoices = choices.filter(choice => chosenIds.includes(choice.value));
  const openChoices = choices.filter(choice => !chosenIds.includes(choice.value));

  return (
    <View style={styles.tasks}>
      <ToggleChoices
        label="Chosen tasks"
        values={chosenIds}
        choices={chosenChoices}
        onChange={next => onChange({ type: 'value', value: next })}
      />
      <ChoiceField
        label="Add a task"
        choices={openChoices}
        selectedValue={null}
        emptyLabel="Choose"
        disabled={openChoices.length === 0}
        search={{
          label: 'Find a task',
          filter: text => {
            const lowered = text.trim().toLocaleLowerCase();
            return openChoices.filter(choice => choice.label.toLocaleLowerCase().includes(lowered));
          },
          toNoMatchMessage: text => `No task matches "${text}".`,
        }}
        onChoose={id => onChange({ type: 'value', value: [...chosenIds, id] })}
      />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  tasks: { flexGrow: 1, flexBasis: 200, minWidth: 0, gap: spacing.xs },
}));
