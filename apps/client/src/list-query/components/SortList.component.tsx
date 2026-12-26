import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { SortListProps } from '../list-query.domain';
import { SORT_DIRECTION_CHOICES } from '../list-query.messages';
import { ChoiceMenuButton } from './ChoiceMenuButton.component';
import { FilterAddButton } from './FilterAddButton.component';
import { RemoveButton } from './RemoveButton.component';

export function SortList<Property extends string>({
  sorts,
  fields,
  onEdit,
}: SortListProps<Property>) {
  const styles = useStyles();
  const unsorted = fields.order.filter(property => sorts.every(sort => sort.property !== property));
  const { soleProperty } = fields;
  const addable = unsorted.filter(property => property !== soleProperty);
  const isSoleSorted = sorts.some(sort => sort.property === soleProperty);
  const [nextProperty] = isSoleSorted ? [] : addable;
  const soleChoices = unsorted.filter(property => property === soleProperty);

  return (
    <View role="group" aria-label="Sorts" style={styles.list}>
      {sorts.length === 0 && <ThemedText variant="muted">{fields.noSortText}</ThemedText>}
      {sorts.length > 0 && <ThemedText variant="muted">Sort by</ThemedText>}
      {sorts.map((sort, index) => {
        const choices = [...soleChoices, sort.property, ...addable].map(property => ({
          value: property,
          label: fields.labels[property],
        }));
        return (
          <View key={index} style={styles.row}>
            <ChoiceMenuButton
              label="Sort field"
              value={sort.property}
              choices={choices}
              onChoose={property =>
                onEdit({ type: 'sortChanged', index, sort: { ...sort, property } })
              }
            />
            {sort.property !== soleProperty && (
              <ChoiceMenuButton
                label="Direction"
                value={sort.direction}
                choices={SORT_DIRECTION_CHOICES}
                onChoose={direction =>
                  onEdit({ type: 'sortChanged', index, sort: { ...sort, direction } })
                }
              />
            )}
            <View style={styles.space} />
            <RemoveButton
              label={`Remove sort ${fields.labels[sort.property]}`}
              onPress={() => onEdit({ type: 'sortRemoved', index })}
            />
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

const useStyles = themedStyles(() => ({
  list: { gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 40 },
  space: { flexGrow: 1 },
}));
