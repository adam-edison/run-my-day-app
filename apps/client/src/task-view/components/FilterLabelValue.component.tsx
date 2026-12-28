import { toChosenLabels } from '@run-my-day/core/label';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LabelName } from '../../label/components/LabelName.component';
import { LabelsPicker } from '../../label/components/LabelsPicker.component';
import { LABEL_KIND_TEXTS } from '../../label/label.messages';
import { FilterAddButton } from '../../list-query/components/FilterAddButton.component';
import { spacing } from '../../theme/theme.domain';
import type { FilterLabelValueProps } from '../task-view.domain';

export function FilterLabelValue({ condition, list, onChange }: FilterLabelValueProps) {
  const [isPicking, setPicking] = useState(false);
  const kind = condition.property === 'category' ? 'category' : 'tag';
  const { field, many } = LABEL_KIND_TEXTS[kind];
  const chosenIds = Array.isArray(condition.value) ? condition.value : [];
  const chosen = toChosenLabels(list.labels, chosenIds);

  return (
    <View style={styles.value}>
      {chosen.length > 0 && (
        <View role="list" aria-label={`Chosen ${many}`} style={styles.names}>
          {chosen.map(label => (
            <View key={label.id} role="listitem">
              <LabelName label={label} />
            </View>
          ))}
        </View>
      )}
      <FilterAddButton
        label="Add"
        accessibleLabel={`Add ${field}`}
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

const styles = StyleSheet.create({
  value: { maxWidth: '100%' },
  names: { gap: spacing.sm, paddingTop: spacing.sm },
});
