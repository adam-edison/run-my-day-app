import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, View } from 'react-native';

import { OptionRow } from '../../layout/components/OptionRow.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { ChoiceRowButtonProps } from '../form.domain';

export function ChoiceRowButton({
  label,
  valueText,
  buttonRef,
  popup,
  isOpen,
  isDisabled,
  onPress,
}: ChoiceRowButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      ref={buttonRef}
      role="button"
      aria-label={`${label}, ${valueText}`}
      aria-haspopup={popup}
      aria-expanded={isOpen}
      disabled={isDisabled}
      style={isDisabled && styles.disabled}
      onPress={onPress}
    >
      <OptionRow label={label}>
        <View style={styles.value}>
          <ThemedText numberOfLines={1} style={styles.text}>
            {valueText}
          </ThemedText>
          <ChevronDown
            size={15}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            style={styles.arrow}
            aria-hidden
          />
        </View>
      </OptionRow>
    </Pressable>
  );
}

const useStyles = themedStyles(() => ({
  disabled: { opacity: 0.42 },
  value: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0, maxWidth: 230 },
  text: { flexShrink: 1, fontSize: fontSize.button },
  arrow: { flexShrink: 0 },
}));
