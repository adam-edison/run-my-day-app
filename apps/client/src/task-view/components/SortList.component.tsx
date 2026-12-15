import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { SortListProps } from '../task-view.domain';
import {
  FILTER_PROPERTY_LABELS,
  SORT_DIRECTION_CHOICES,
  SORT_PROPERTY_ORDER,
} from '../task-view.messages';
import { ChoiceMenuButton } from './ChoiceMenuButton.component';
import { FilterAddButton } from './FilterAddButton.component';
import { RemoveButton } from './RemoveButton.component';

export function SortList({ sorts, onEdit }: SortListProps) {
  const styles = useStyles();
  const unsorted = SORT_PROPERTY_ORDER.filter(property =>
    sorts.every(sort => sort.property !== property)
  );
  const [nextProperty] = unsorted;

  return (
    <View role="group" aria-label="Sorts" style={styles.list}>
      {sorts.length === 0 && <ThemedText variant="muted">Sorted by date created.</ThemedText>}
      {sorts.map((sort, index) => {
        const choices = [sort.property, ...unsorted].map(property => ({
          value: property,
          label: FILTER_PROPERTY_LABELS[property],
        }));
        return (
          <View key={index} style={styles.row}>
            <ThemedText variant="muted" style={styles.lead}>
              {index === 0 ? 'Sort by' : 'Then by'}
            </ThemedText>
            <ChoiceMenuButton
              label="Sort field"
              value={sort.property}
              choices={choices}
              onChoose={property =>
                onEdit({ type: 'sortChanged', index, sort: { ...sort, property } })
              }
            />
            <View style={styles.direction}>
              <ChoiceMenuButton
                label="Direction"
                value={sort.direction}
                choices={SORT_DIRECTION_CHOICES}
                onChoose={direction =>
                  onEdit({ type: 'sortChanged', index, sort: { ...sort, direction } })
                }
              />
              <RemoveButton
                label={`Remove sort ${FILTER_PROPERTY_LABELS[sort.property]}`}
                onPress={() => onEdit({ type: 'sortRemoved', index })}
              />
            </View>
          </View>
        );
      })}
      {nextProperty !== undefined && (
        <FilterAddButton
          label="Add sort"
          onPress={() => onEdit({ type: 'sortAdded', property: nextProperty })}
        />
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  list: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  lead: { width: 76 },
  direction: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
}));
