import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { RunLoopBarsProps } from '../routine-run.domain';

const MAX_SEPARATE_BARS = 12;
const BAR_WIDTH = 18;

export function RunLoopBars({ number, count }: RunLoopBarsProps) {
  const styles = useStyles();
  const finishedCount = number - 1;

  if (count > MAX_SEPARATE_BARS) {
    return (
      <View aria-hidden testID="filling-loop-bar" style={[styles.bar, styles.fillingBar]}>
        <View style={[styles.fill, { width: `${(finishedCount / count) * 100}%` }]} />
      </View>
    );
  }

  return (
    <View aria-hidden style={styles.bars}>
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          testID="loop-bar"
          style={[
            styles.bar,
            index < finishedCount && styles.finishedBar,
            index === finishedCount && styles.currentBar,
          ]}
        />
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  bars: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs },
  bar: {
    width: BAR_WIDTH,
    height: 6,
    borderRadius: radius.base,
    backgroundColor: colors.border,
  },
  finishedBar: { backgroundColor: colors.mutedForeground },
  currentBar: { backgroundColor: colors.primary },
  fillingBar: { alignSelf: 'center', width: 216, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary },
}));
