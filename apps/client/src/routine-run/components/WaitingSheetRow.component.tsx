import { toBackgroundTimeLeft, toMinutesLeftText } from '@run-my-day/core/routine-run';
import Timer from 'lucide-react-native/icons/timer';
import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { WaitingSheetRowProps } from '../routine-run.domain';
import { AddTimeButton } from './AddTimeButton.component';

export function WaitingSheetRow({ step, now, onExtend }: WaitingSheetRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { id, stepTitle } = step;
  const leftMilliseconds = toBackgroundTimeLeft(step, now);

  return (
    <View role="listitem" style={styles.row}>
      <Timer size={16} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      <View style={styles.texts}>
        <ThemedText numberOfLines={2} style={styles.name}>
          {stepTitle}
        </ThemedText>
        <ThemedText variant="muted" style={styles.time}>
          {toMinutesLeftText(leftMilliseconds)}
        </ThemedText>
      </View>
      <View style={styles.addTime}>
        <AddTimeButton
          stepTitle={stepTitle}
          onExtend={addedSeconds => onExtend(id, addedSeconds)}
        />
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  texts: { flex: 1, minWidth: 0 },
  name: { fontFamily: fontFamily.medium, lineHeight: 20 },
  time: { fontSize: fontSize.caption, lineHeight: 18, fontVariant: ['tabular-nums'] },
  addTime: { width: 124 },
}));
