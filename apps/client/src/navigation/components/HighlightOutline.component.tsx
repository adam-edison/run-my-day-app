import { StyleSheet, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';

export function HighlightOutline() {
  const styles = useStyles();
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.outline]} />;
}

const useStyles = themedStyles(colors => ({
  outline: { borderWidth: 2, borderColor: colors.primary },
}));
