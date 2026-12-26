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
  pauseText,
}: CountdownProps) {
  const styles = useStyles();
  const pausedLabel = pauseText !== null && <Text style={styles.pausedLabel}>{pauseText}</Text>;

  if (isOvertime) {
    const overMilliseconds = -leftMilliseconds;
    return (
      <View style={[styles.box, styles.overtimeBox]}>
        <Text role="timer" aria-label={toOvertimeLabel(overMilliseconds)} style={styles.time}>
          {toOvertimeText(overMilliseconds)}
        </Text>
        {pausedLabel}
      </View>
    );
  }

  const fillPercent = toFillPercent(leftMilliseconds, totalMilliseconds);
  const left = Math.min(leftMilliseconds, totalMilliseconds);

  return (
    <View style={styles.box}>
      <View style={[styles.fill, { height: `${fillPercent}%` }]} />
      <Text role="timer" aria-label="Time left" style={styles.time}>
        {toCountdownText(left)}
      </Text>
      {pausedLabel}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: 178,
    marginTop: 14,
    marginBottom: 15,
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
    fontFamily: fontFamily.semibold,
    fontSize: 76,
    lineHeight: 80,
    fontVariant: ['tabular-nums'],
  },
  pausedLabel: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    lineHeight: 16,
    fontVariant: ['tabular-nums'],
  },
}));
