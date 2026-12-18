import { toCountdownText, toOvertimeLabel, toOvertimeText } from '@run-my-day/core/routine-run';
import { Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius } from '../../theme/theme.domain';
import type { CountdownProps } from '../routine-run.domain';

const OVERTIME_BORDER_WIDTH = 2;

export function Countdown({ leftMilliseconds, totalMilliseconds, isOvertime }: CountdownProps) {
  const styles = useStyles();

  if (isOvertime) {
    const overMilliseconds = -leftMilliseconds;
    return (
      <View style={[styles.box, styles.overtimeBox]}>
        <Text
          role="timer"
          aria-label={toOvertimeLabel(overMilliseconds)}
          style={[styles.time, styles.overtimeTime]}
        >
          {toOvertimeText(overMilliseconds)}
        </Text>
      </View>
    );
  }

  const positiveLeft = Math.max(leftMilliseconds, 0);
  const left = Math.min(positiveLeft, totalMilliseconds);
  const fillPercent = totalMilliseconds === 0 ? 0 : (left / totalMilliseconds) * 100;

  return (
    <View style={styles.box}>
      <View style={[styles.fill, { height: `${fillPercent}%` }]} />
      <Text role="timer" aria-label="Time left" style={styles.time}>
        {toCountdownText(left)}
      </Text>
    </View>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  box: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 300,
    height: sizes.buttonHeight * 3,
    overflow: 'hidden',
    borderRadius: radius.card,
    backgroundColor: colors.accent,
  },
  overtimeBox: { borderWidth: OVERTIME_BORDER_WIDTH, borderColor: colors.primary },
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.highlight,
  },
  time: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: sizes.pageTitle * 2.2,
    fontVariant: ['tabular-nums'],
  },
  overtimeTime: { color: colors.accentForeground },
}));
