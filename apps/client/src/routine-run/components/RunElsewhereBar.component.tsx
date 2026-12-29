import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { RunElsewhereBarProps } from '../routine-run.domain';

export function RunElsewhereBar({ run, onRunHere }: RunElsewhereBarProps) {
  const styles = useStyles();
  const { runId, routineName, isPaused } = run;
  const place = isPaused ? 'paused on another device' : 'on another device';

  return (
    <View role="group" aria-label={`${routineName} ${place}`} style={styles.bar}>
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.name}>
          {routineName}
        </Text>
        <Text numberOfLines={1} style={styles.place}>
          {place}
        </Text>
      </View>
      <Pressable role="button" style={styles.button} onPress={() => onRunHere(runId)}>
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
