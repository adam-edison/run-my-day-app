import { toChosenLabels } from '@run-my-day/core/label';
import { useState } from 'react';
import { View } from 'react-native';

import { LabelsPicker } from '../../label/components/LabelsPicker.component';
import { LABEL_KIND_TEXTS } from '../../label/label.messages';
import { FilterAddButton } from '../../list-query/components/FilterAddButton.component';
import { ToggleChoices } from '../../list-query/components/ToggleChoices.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { FilterLabelValueProps } from '../task-view.domain';

export function FilterLabelValue({ condition, list, onChange }: FilterLabelValueProps) {
  const styles = useStyles();
  const [isPicking, setPicking] = useState(false);
  const kind = condition.property === 'category' ? 'category' : 'tag';
  const chosenIds = Array.isArray(condition.value) ? condition.value : [];
  const chosen = toChosenLabels(list.labels, chosenIds);
  const choices = chosen.map(({ id, name }) => ({ value: id, label: name }));

  return (
    <View style={styles.values}>
      {choices.length > 0 && (
        <ToggleChoices
          label="Chosen values"
          values={chosenIds}
          choices={choices}
          onChange={ids => onChange({ type: 'value', value: ids })}
        />
      )}
      <FilterAddButton
        label="Add"
        accessibleLabel={`Add ${LABEL_KIND_TEXTS[kind].field}`}
        onPress={() => setPicking(true)}
      />
      {isPicking && (
        <LabelsPicker
          kind={kind}
          list={list}
          chosenTitle="In this filter"
          chosenIds={chosenIds}
          onChange={ids => onChange({ type: 'value', value: ids })}
          onClose={() => setPicking(false)}
        />
      )}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  values: { gap: spacing.xs, maxWidth: '100%' },
}));
