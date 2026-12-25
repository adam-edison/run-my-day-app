import {
  toCountdownText,
  toFillPercent,
  toOvertimeLabel,
  toOvertimeText,
} from '@run-my-day/core/routine-run';
import { Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { CountdownProps } from '../routine-run.domain';

export function Countdown({
  leftMilliseconds,
  totalMilliseconds,
  isOvertime,
  isPaused,
}: CountdownProps) {
  const styles = useStyles();
  const pausedLabel = isPaused && <Text style={styles.pausedLabel}>Paused</Text>;

  if (isOvertime) {
    const overMilliseconds = -leftMilliseconds;
    return (
      <View style={[styles.box, styles.overtimeBox]}>
        {pausedLabel}
        <Text
          role="timer"
          aria-label={toOvertimeLabel(overMilliseconds)}
          style={[styles.time, styles.overtimeTime, isPaused && styles.pausedTime]}
        >
          {toOvertimeText(overMilliseconds)}
        </Text>
      </View>
    );
  }

  const fillPercent = toFillPercent(leftMilliseconds, totalMilliseconds);
  const left = Math.min(leftMilliseconds, totalMilliseconds);

  return (
    <View style={styles.box}>
      <View style={[styles.fill, { height: `${fillPercent}%` }]} />
      {pausedLabel}
      <Text
        role="timer"
        aria-label="Time left"
        style={[styles.time, isPaused && styles.pausedTime]}
      >
        {toCountdownText(left)}
      </Text>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  box: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: 178,
    overflow: 'hidden',
    borderRadius: radius.base,
    backgroundColor: colors.timerEmpty,
  },
  overtimeBox: { backgroundColor: colors.timerOver },
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.timerFull,
  },
  time: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: 76,
    fontVariant: ['tabular-nums'],
  },
  overtimeTime: { color: colors.foreground },
  pausedTime: { color: colors.mutedForeground },
  pausedLabel: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
}));
