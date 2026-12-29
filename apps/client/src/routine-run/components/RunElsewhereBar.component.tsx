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

  const { routineName, isPaused, pausedRoutineNames } = runElsewhere;
  const place = isPaused ? 'paused on another device' : 'on another device';

  return (
    <View role="group" aria-label={`${routineName} ${place}`} style={styles.bar}>
      <View style={styles.text}>
        <View style={styles.run}>
          <Text numberOfLines={1} style={styles.name}>
            {routineName}
          </Text>
          <Text numberOfLines={1} style={styles.place}>
            {place}
          </Text>
        </View>
        {pausedRoutineNames.length > 0 && (
          <Text numberOfLines={1} style={styles.pausedRuns}>
            <Text style={styles.paused}>Paused </Text>
            {pausedRoutineNames.join(', ')}
          </Text>
        )}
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
    minHeight: 44,
    paddingLeft: 12,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.now,
  },
  text: { flex: 1, gap: 2, minWidth: 0, paddingVertical: 9 },
  run: { flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  pausedRuns: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
  },
  paused: { color: colors.mutedForeground, fontFamily: fontFamily.regular },
  place: {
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
