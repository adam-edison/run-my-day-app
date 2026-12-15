import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { FilterGroupProps } from '../task-view.domain';
import { FilterAddButton } from './FilterAddButton.component';
import { FilterConditionRow } from './FilterConditionRow.component';
import { FilterConnector } from './FilterConnector.component';

export function FilterGroup({ group, groupIndex, tasks, onEdit }: FilterGroupProps) {
  const styles = useStyles();

  return (
    <View role="list" style={styles.list}>
      {group.conditions.map((item, index) => {
        const place = { groupIndex, index };
        const key = `${index}-${item.type}`;

        if (item.type === 'condition') {
          return (
            <View key={key} role="listitem">
              <FilterConditionRow
                condition={item}
                place={place}
                group={group}
                tasks={tasks}
                onEdit={onEdit}
              />
            </View>
          );
        }

        return (
          <View key={key} role="listitem" style={styles.nestedRow}>
            <FilterConnector index={index} group={group} groupIndex={groupIndex} onEdit={onEdit} />
            <View role="group" aria-label="Filter group" style={styles.nested}>
              <FilterGroup group={item} groupIndex={index} tasks={tasks} onEdit={onEdit} />
              <FilterAddButton
                label="Add filter"
                onPress={() => onEdit({ type: 'conditionAdded', groupIndex: index })}
              />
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
}));
