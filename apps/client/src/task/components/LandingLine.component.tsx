import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import type { LandingLineProps } from '../step-list-row.domain';

const firstGuideLeft = 35;

const guideDistance = 17;

export function LandingLine({ level }: LandingLineProps) {
  const styles = useStyles();
  const left = level === 0 ? 0 : firstGuideLeft + (level - 1) * guideDistance;
  return <View testID={`landing-line-level-${level}`} style={[styles.line, { left }]} />;
}

const useStyles = themedStyles(colors => ({
  line: {
    position: 'absolute',
    top: 0,
    right: 0,
    height: 3,
    backgroundColor: colors.primary,
    pointerEvents: 'none',
  },
}));
