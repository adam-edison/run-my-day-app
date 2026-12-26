import { isGroupAllowedIn } from '@run-my-day/core/list-query';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { FilterGroupProps } from '../list-query.domain';
import { FilterAddButton } from './FilterAddButton.component';
import { FilterConditionRow } from './FilterConditionRow.component';
import { FilterConnector } from './FilterConnector.component';
import { RemoveButton } from './RemoveButton.component';

export function FilterGroup<Property extends string>({
  group,
  groupPath,
  fields,
  onEdit,
}: FilterGroupProps<Property>) {
  const styles = useStyles();

  return (
    <View role="list" style={styles.list}>
      {group.conditions.map((item, index) => {
        const key = `${groupPath.join('.')}-${index}-${item.type}`;

        if (item.type === 'condition') {
          return (
            <View key={key} role="listitem" style={styles.item}>
              {index > 0 && (
                <FilterConnector
                  index={index}
                  group={group}
                  groupPath={groupPath}
                  onEdit={onEdit}
                />
              )}
              <FilterConditionRow
                condition={item}
                place={{ groupPath, index }}
                fields={fields}
                onEdit={onEdit}
              />
            </View>
          );
        }

        const nestedPath = [...groupPath, index];
        return (
          <View key={key} role="listitem" style={styles.item}>
            {index > 0 && (
              <FilterConnector index={index} group={group} groupPath={groupPath} onEdit={onEdit} />
            )}
            <View role="group" aria-label="Filter group" style={styles.nested}>
              <FilterGroup group={item} groupPath={nestedPath} fields={fields} onEdit={onEdit} />
              <View style={styles.actions}>
                <FilterAddButton
                  label="Add filter"
                  onPress={() => onEdit({ type: 'conditionAdded', groupPath: nestedPath })}
                />
                {isGroupAllowedIn(nestedPath) && (
                  <FilterAddButton
                    label="Add group"
                    onPress={() => onEdit({ type: 'groupAdded', groupPath: nestedPath })}
                  />
                )}
                <View style={styles.spacer} />
                <RemoveButton
                  label="Remove group"
                  onPress={() => onEdit({ type: 'itemRemoved', place: { groupPath, index } })}
                />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  list: { gap: spacing.sm },
  item: { gap: spacing.sm },
  nested: {
    gap: spacing.sm,
    marginVertical: spacing.xs,
    paddingLeft: 9,
    borderLeftWidth: 2,
    borderLeftColor: colors.primary,
  },
  spacer: { flexGrow: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
}));
