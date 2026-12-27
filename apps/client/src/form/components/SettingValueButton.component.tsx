import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, StyleSheet } from 'react-native';

import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { SettingValueButtonProps } from '../form.domain';

export function SettingValueButton({
  icon,
  label,
  valueText,
  popup,
  isOpen,
  isDisabled,
  onPress,
}: SettingValueButtonProps) {
  const { mutedForeground } = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={`${label}, ${valueText}`}
      aria-haspopup={popup}
      aria-expanded={isOpen}
      aria-busy={isDisabled}
      aria-disabled={isDisabled}
      style={isDisabled && styles.disabled}
      onPress={isDisabled ? undefined : onPress}
    >
      <IconSettingRow icon={icon} label={label} value={valueText}>
        <ChevronDown
          size={16}
          color={mutedForeground}
          strokeWidth={iconStrokeWidth}
          style={styles.chevron}
          aria-hidden
        />
      </IconSettingRow>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.42 },
  chevron: { flexShrink: 0 },
});
