import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, spacing } from '../../theme/theme.domain';
import type { AddOptionGroupProps } from '../routine.domain';
import { toAddOptionId } from '../routine.messages';
import { AddOptionRow } from './AddOptionRow.component';

export function AddOptionGroup({
  label,
  options,
  highlightedId,
  isHoverShown,
  isDisabled,
  onChoose,
}: AddOptionGroupProps) {
  const styles = useStyles();

  if (options.length === 0) {
    return null;
  }

  const rows = options.map(option => (
    <AddOptionRow
      key={toAddOptionId(option)}
      option={option}
      isHighlighted={toAddOptionId(option) === highlightedId}
      isHoverShown={isHoverShown}
      isDisabled={isDisabled}
      onPress={() => onChoose(option)}
    />
  ));

  if (label === null) {
    return rows;
  }

  return (
    <View role="group" aria-label={label} style={styles.group}>
      <ThemedText variant="muted" style={styles.title}>
        {label}
      </ThemedText>
      {rows}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  group: { paddingTop: spacing.sm },
  title: { paddingHorizontal: spacing.md, paddingBottom: spacing.xs, fontSize: fontSize.caption },
}));
