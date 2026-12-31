import ArrowRightLeft from 'lucide-react-native/icons/arrow-right-left';
import Check from 'lucide-react-native/icons/check';
import CirclePause from 'lucide-react-native/icons/circle-pause';
import Layers from 'lucide-react-native/icons/layers';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SkipForward from 'lucide-react-native/icons/skip-forward';
import SquareCheck from 'lucide-react-native/icons/square-check';
import Timer from 'lucide-react-native/icons/timer';
import { View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { RunOutlineIconProps } from '../run-steps.domain';

const ICON_SIZE = 16;
const ENDED_STROKE_WIDTH = 2.25;
const BAR_HEIGHTS = [8, 12, 6];

const kindIcons = {
  routine: RefreshCw,
  view: ArrowRightLeft,
  task: SquareCheck,
  group: Layers,
  step: Timer,
};

export function RunOutlineIcon({ line }: RunOutlineIconProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  if (line.phase === 'current') {
    return (
      <View aria-hidden style={styles.bars}>
        {BAR_HEIGHTS.map(height => (
          <View key={height} style={[styles.bar, { height }]} />
        ))}
      </View>
    );
  }

  if (line.phase === 'done') {
    return (
      <Check
        size={ICON_SIZE}
        color={colors.mutedForeground}
        strokeWidth={ENDED_STROKE_WIDTH}
        aria-label="Done"
      />
    );
  }

  if (line.phase === 'skipped') {
    return (
      <SkipForward
        size={ICON_SIZE}
        color={colors.mutedForeground}
        strokeWidth={ENDED_STROKE_WIDTH}
        aria-hidden
      />
    );
  }

  if (line.phase === 'stopped') {
    return (
      <CirclePause
        size={ICON_SIZE}
        color={colors.mutedForeground}
        strokeWidth={ENDED_STROKE_WIDTH}
        aria-hidden
      />
    );
  }

  const KindIcon = kindIcons[line.kind];
  return (
    <KindIcon
      size={ICON_SIZE}
      color={colors.mutedForeground}
      strokeWidth={iconStrokeWidth}
      aria-hidden
    />
  );
}

const useStyles = themedStyles(colors => ({
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2.25,
    width: ICON_SIZE,
    height: 14,
    paddingBottom: 1,
  },
  bar: { width: 2.5, borderRadius: 1, backgroundColor: colors.focus },
}));
