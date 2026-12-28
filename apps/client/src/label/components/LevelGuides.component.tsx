import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import type { LevelGuidesProps } from '../label-row.domain';

export function LevelGuides({ level }: LevelGuidesProps) {
  const styles = useStyles();
  return Array.from({ length: level - 1 }, (_, index) => <View key={index} style={styles.guide} />);
}

const useStyles = themedStyles(colors => ({
  guide: {
    alignSelf: 'stretch',
    width: 2,
    marginLeft: 11,
    marginRight: 5,
    backgroundColor: colors.border,
  },
}));
