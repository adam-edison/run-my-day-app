import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { useRunElsewhere } from '../hooks/use-run-elsewhere.hook';

export function RunElsewhereBar() {
  const styles = useStyles();
  const { runElsewhere, runHere } = useRunElsewhere();

  if (runElsewhere === null) {
    return null;
  }

  const { routineName } = runElsewhere;

  return (
    <View role="group" aria-label={`${routineName} on another device`} style={styles.bar}>
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.name}>
          {routineName}
        </Text>
        <Text numberOfLines={1} style={styles.device}>
          on another device
        </Text>
      </View>
      <Pressable role="button" style={styles.button} onPress={() => void runHere()}>
        <Text style={styles.runHere}>Run here</Text>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingLeft: 12,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.now,
  },
  text: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 7, minWidth: 0 },
  device: {
    flexShrink: 0,
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.label,
  },
  name: {
    flexShrink: 1,
    minWidth: 0,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.button,
  },
  button: { justifyContent: 'center', height: 43, paddingHorizontal: 10 },
  runHere: { color: colors.focus, fontFamily: fontFamily.semibold, fontSize: 14 },
}));
