import Square from 'lucide-react-native/icons/square';
import SquareCheck from 'lucide-react-native/icons/square-check';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { CheckboxFieldProps } from '../form.domain';

export function CheckboxField({ label, hint, isChecked, isDisabled, onPress }: CheckboxFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const BoxIcon = isChecked ? SquareCheck : Square;

  return (
    <View style={styles.field}>
      <Pressable
        role="checkbox"
        aria-label={label}
        aria-checked={isChecked}
        disabled={isDisabled}
        style={[styles.row, isDisabled && styles.disabledRow]}
        onPress={onPress}
      >
        <View style={styles.box}>
          <BoxIcon
            size={20}
            color={isChecked ? colors.accentForeground : colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </View>
        <ThemedText style={styles.label}>{label}</ThemedText>
      </Pressable>
      <ThemedText variant="muted">{hint}</ThemedText>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  field: { gap: spacing.xxs },
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 36 },
  disabledRow: { opacity: 0.5 },
  box: { alignItems: 'center', justifyContent: 'center', width: 28 },
  label: { fontFamily: fontFamily.medium },
}));
