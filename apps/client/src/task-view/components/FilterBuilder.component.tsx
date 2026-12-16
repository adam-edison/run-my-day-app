import { Pressable, Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { FilterBuilderProps } from '../task-view.domain';
import { toMatchCountText } from '../task-view.messages';
import { FilterAddButton } from './FilterAddButton.component';
import { FilterGroup } from './FilterGroup.component';

export function FilterBuilder({
  filter,
  tasks,
  matchCount,
  taskCount,
  onEdit,
}: FilterBuilderProps) {
  const styles = useStyles();

  return (
    <View role="group" aria-label="Filters" style={styles.builder}>
      {filter.conditions.length > 0 && (
        <FilterGroup group={filter} groupPath={[]} tasks={tasks} onEdit={onEdit} />
      )}
      <View style={styles.actions}>
        <FilterAddButton
          label="Add filter"
          onPress={() => onEdit({ type: 'conditionAdded', groupPath: [] })}
        />
        <FilterAddButton
          label="Add group"
          onPress={() => onEdit({ type: 'groupAdded', groupPath: [] })}
        />
        <View style={styles.spacer} />
        <Pressable
          role="button"
          aria-label="Clear"
          style={styles.clear}
          onPress={() => onEdit({ type: 'cleared' })}
        >
          <Text style={styles.clearText}>Clear</Text>
        </Pressable>
      </View>
      <ThemedText variant="muted" aria-live="polite">
        {toMatchCountText(matchCount, taskCount)}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  builder: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  spacer: { flexGrow: 1 },
  clear: {
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  clearText: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
}));
