import { Pressable, Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { FilterBuilderProps } from '../list-query.domain';
import { FilterAddButton } from './FilterAddButton.component';
import { FilterGroup } from './FilterGroup.component';

export function FilterBuilder<Property extends string>({
  filter,
  fields,
  matchText,
  onEdit,
}: FilterBuilderProps<Property>) {
  const styles = useStyles();

  return (
    <View role="group" aria-label="Filters" style={styles.builder}>
      {filter.conditions.length > 0 && <ThemedText variant="muted">Where</ThemedText>}
      {filter.conditions.length > 0 && (
        <FilterGroup group={filter} groupPath={[]} fields={fields} onEdit={onEdit} />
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
      {matchText !== null && (
        <ThemedText variant="muted" role="status" style={styles.matches}>
          {matchText}
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  builder: { gap: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  spacer: { flexGrow: 1 },
  clear: {
    height: 38,
    justifyContent: 'center',
    paddingLeft: 10,
  },
  clearText: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
  matches: {
    paddingTop: 9,
    paddingBottom: 3,
    borderTopWidth: 1,
    borderColor: colors.border,
    fontSize: 13.5,
  },
}));
