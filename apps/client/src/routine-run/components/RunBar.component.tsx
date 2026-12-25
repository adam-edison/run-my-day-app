import { toRunBarTime } from '@run-my-day/core/routine-run';
import { Link } from 'expo-router';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import { useRunningRoutine } from '../hooks/use-routine-run.hook';
import type { RunBarProps } from '../routine-run.domain';

export function RunBar({ isShown }: RunBarProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { state, now, isGoing } = useRunningRoutine(isShown);

  if (!isShown || !isGoing) {
    return null;
  }

  const { routineId, routineName, steps, currentIndex, pausedAt } = state;
  const stepTitle = steps[currentIndex]?.stepTitle ?? '';
  const time = toRunBarTime(state, now);

  return (
    <Link href={{ pathname: '/routines/[id]/run', params: { id: routineId } }} asChild>
      <Pressable
        aria-label={`Open the run of ${routineName}, ${stepTitle}, ${time.label}`}
        style={styles.bar}
      >
        <View style={styles.iconBox}>
          <View style={[styles.fill, { height: `${time.fillPercent}%` }]} />
          <View>
            <RefreshCw
              size={16}
              color={colors.foreground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          </View>
        </View>
        <Text numberOfLines={1} style={styles.stepTitle}>
          {stepTitle}
        </Text>
        <Text style={[styles.time, pausedAt !== null && styles.pausedTime]}>{time.text}</Text>
        <ChevronUp size={18} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    paddingLeft: 8,
    paddingRight: 13,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.now,
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    overflow: 'hidden',
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.timerFull,
  },
  stepTitle: {
    flex: 1,
    minWidth: 0,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.button,
  },
  time: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  pausedTime: { color: colors.focus },
}));
