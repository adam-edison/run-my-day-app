import { toChosenLabels } from '@run-my-day/core/label';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { LabelName } from '../../label/components/LabelName.component';
import { LabelsPicker } from '../../label/components/LabelsPicker.component';
import { LABEL_KIND_TEXTS } from '../../label/label.messages';
import { FilterAddButton } from '../../list-query/components/FilterAddButton.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { FilterLabelValueProps } from '../task-view.domain';

export function FilterLabelValue({ condition, list, onChange }: FilterLabelValueProps) {
  const styles = useStyles();
  const colors = useThemeColors();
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
              <Pressable
                role="button"
                aria-label={`Remove ${label.name}`}
                style={styles.name}
                onPress={() =>
                  onChange({ type: 'value', value: chosenIds.filter(id => id !== label.id) })
                }
              >
                <LabelName label={label} />
                <X
                  size={13}
                  color={colors.mutedForeground}
                  strokeWidth={iconStrokeWidth}
                  aria-hidden
                />
              </Pressable>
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

const useStyles = themedStyles(() => ({
  value: { maxWidth: '100%' },
  names: { paddingTop: spacing.xs },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    maxWidth: '100%',
    minHeight: 34,
  },
}));
