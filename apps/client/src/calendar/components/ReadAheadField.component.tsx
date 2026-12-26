import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { ReadAheadFieldProps } from '../calendar.domain';
import { ReadAheadDialog } from './ReadAheadDialog.component';

export function ReadAheadField({
  daysAhead,
  disabled,
  onOpen,
  ...dialogProps
}: ReadAheadFieldProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const value = `${daysAhead} days`;

  return (
    <>
      <Pressable
        role="button"
        aria-label={`Read ahead, ${value}`}
        aria-haspopup="dialog"
        disabled={disabled}
        style={[styles.row, disabled && styles.disabledRow]}
        onPress={onOpen}
      >
        <ThemedText style={styles.label}>Read ahead</ThemedText>
        <ThemedText variant="muted">{value}</ThemedText>
        <ChevronDown
          size={16}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      <ReadAheadDialog {...dialogProps} />
    </>
  );
}

const rowHeight = 50;

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: rowHeight,
    marginHorizontal: -cardPadding,
    paddingHorizontal: cardPadding,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  disabledRow: { opacity: 0.42 },
  label: { flex: 1 },
}));
