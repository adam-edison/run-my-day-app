import { StyleSheet } from 'react-native';

import { OptionLine } from '../../layout/components/OptionLine.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { MusicSettingRowProps } from '../music-library.domain';

export function MusicSettingRow({ icon: Icon, label, children }: MusicSettingRowProps) {
  const { mutedForeground } = useThemeColors();

  return (
    <OptionLine>
      <Icon size={16} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      <ThemedText numberOfLines={1} style={styles.label}>
        {label}
      </ThemedText>
      {children}
    </OptionLine>
  );
}

const styles = StyleSheet.create({
  label: { flex: 1, minWidth: 0, fontSize: fontSize.button },
});
