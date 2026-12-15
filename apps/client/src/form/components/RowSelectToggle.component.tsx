import { Pressable, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import type { RowSelectToggleProps } from '../form.domain';

export function RowSelectToggle({ name, isSelected, height, onToggle }: RowSelectToggleProps) {
  const styles = useStyles();

  return (
    <Pressable
      role="checkbox"
      aria-label={`Select ${name}`}
      aria-checked={isSelected}
      style={[styles.toggle, { height }]}
      onPress={onToggle}
    >
      <View style={[styles.circle, isSelected && styles.selectedCircle]} />
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  circle: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: colors.mutedForeground,
    borderRadius: radius.pill,
  },
  selectedCircle: { borderColor: colors.primary, backgroundColor: colors.primary },
  toggle: { alignItems: 'center', justifyContent: 'center', width: 28 },
}));
