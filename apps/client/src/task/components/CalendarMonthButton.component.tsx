import { toMonthTitle } from '@run-my-day/core/task';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { hiddenHeading } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { CalendarMonthButtonProps } from '../due.domain';
import { CalendarMonthSheet } from './CalendarMonthSheet.component';

export function CalendarMonthButton({ month, onShiftMonth }: CalendarMonthButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const styles = useStyles();
  const colors = useThemeColors();
  const title = toMonthTitle(month);

  return (
    <>
      <Pressable
        role="button"
        aria-label={`${title}, choose a year and a month`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        style={styles.button}
        onPress={() => setIsOpen(true)}
      >
        <ThemedText aria-hidden numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
        <ChevronDown
          size={15}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      <ThemedText aria-live="polite" style={hiddenHeading}>
        {title}
      </ThemedText>
      <CalendarMonthSheet
        month={month}
        isOpen={isOpen}
        onShiftMonth={onShiftMonth}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}

const useStyles = themedStyles((_colors, sizes) => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    height: sizes.inputHeight - 2,
  },
  title: { flexShrink: 1, fontFamily: fontFamily.semibold },
}));
