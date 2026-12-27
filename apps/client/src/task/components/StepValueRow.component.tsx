import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, View } from 'react-native';

import { SettingRow } from '../../layout/components/SettingRow.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { StepValueRowProps } from '../step-dialog.domain';

export function StepValueRow({
  label,
  value,
  canEdit,
  popup = 'dialog',
  onPress,
}: StepValueRowProps) {
  const colors = useThemeColors();
  const name = `${label}, ${value}`;
  const shownValue = <ThemedText variant="muted">{value}</ThemedText>;

  return canEdit ? (
    <Pressable role="button" aria-label={name} aria-haspopup={popup} onPress={onPress}>
      <SettingRow label={label}>
        {shownValue}
        <ChevronDown
          size={16}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </SettingRow>
    </Pressable>
  ) : (
    <View role="group" aria-label={name}>
      <SettingRow label={label}>{shownValue}</SettingRow>
    </View>
  );
}
