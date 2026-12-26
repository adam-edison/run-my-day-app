import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import type { SwitchMarkProps } from '../form.domain';

export function SwitchMark({ isOn }: SwitchMarkProps) {
  const styles = useStyles();

  return (
    <View aria-hidden style={[styles.track, isOn && styles.trackOn]}>
      <View style={[styles.thumb, isOn && styles.thumbOn]} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  track: {
    flexShrink: 0,
    width: 42,
    height: 25,
    padding: 3,
    borderRadius: radius.base,
    backgroundColor: colors.switchOff,
  },
  trackOn: { backgroundColor: colors.primary },
  thumb: { width: 19, height: 19, borderRadius: radius.base, backgroundColor: colors.switchThumb },
  thumbOn: { marginLeft: 17 },
}));
