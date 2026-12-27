import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, StyleSheet } from 'react-native';

import { SettingRow } from '../../layout/components/SettingRow.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { ReadAheadFieldProps } from '../calendar.domain';
import { ReadAheadDialog } from './ReadAheadDialog.component';

export function ReadAheadField({
  daysAhead,
  disabled,
  onOpen,
  ...dialogProps
}: ReadAheadFieldProps) {
  const colors = useThemeColors();
  const value = `${daysAhead} days`;

  return (
    <>
      <Pressable
        role="button"
        aria-label={`Read ahead, ${value}`}
        aria-haspopup="dialog"
        disabled={disabled}
        style={disabled && styles.disabledRow}
        onPress={onOpen}
      >
        <SettingRow label="Read ahead">
          <ThemedText variant="muted" style={styles.value}>
            {value}
          </ThemedText>
          <ChevronDown
            size={16}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </SettingRow>
      </Pressable>
      <ReadAheadDialog {...dialogProps} />
    </>
  );
}

const styles = StyleSheet.create({
  disabledRow: { opacity: 0.42 },
  value: { fontSize: fontSize.label },
});
