import { isGroupAllowedIn } from '@run-my-day/core/task-view-builder';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { FilterGroupProps } from '../task-view.domain';
import { FilterAddButton } from './FilterAddButton.component';
import { FilterConditionRow } from './FilterConditionRow.component';
import { FilterConnector } from './FilterConnector.component';

export function FilterGroup({ group, groupPath, tasks, onEdit }: FilterGroupProps) {
  const styles = useStyles();

  return (
    <View role="list" style={styles.list}>
      {group.conditions.map((item, index) => {
        const key = `${groupPath.join('.')}-${index}-${item.type}`;

        if (item.type === 'condition') {
          return (
            <View key={key} role="listitem">
              <FilterConditionRow
                condition={item}
                place={{ groupPath, index }}
                group={group}
                tasks={tasks}
                onEdit={onEdit}
              />
            </View>
          );
        }

        const nestedPath = [...groupPath, index];
        return (
          <View key={key} role="listitem" style={styles.nestedRow}>
            <FilterConnector index={index} group={group} groupPath={groupPath} onEdit={onEdit} />
            <View role="group" aria-label="Filter group" style={styles.nested}>
              <FilterGroup group={item} groupPath={nestedPath} tasks={tasks} onEdit={onEdit} />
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
  nestedRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: spacing.xs },
  nested: {
    flexGrow: 1,
    flexBasis: 240,
    minWidth: 0,
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.row,
    backgroundColor: colors.background,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
}));
