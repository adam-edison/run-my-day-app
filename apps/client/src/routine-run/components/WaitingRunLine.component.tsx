import { Pressable, Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, spacing } from '../../theme/theme.domain';
import type { WaitingRunLineProps } from '../routine-run.domain';

export function WaitingRunLine({ waitingRuns, onResume }: WaitingRunLineProps) {
  const styles = useStyles();
  const waiting = waitingRuns.at(-1);

  if (waiting === undefined) {
    return null;
  }

  const { runId, routineName } = waiting;

  return (
    <View role="group" aria-label={`Paused ${routineName}`} style={styles.row}>
      <ThemedText variant="muted" style={styles.paused}>
        Paused
      </ThemedText>
      <ThemedText numberOfLines={1} style={styles.name}>
        {routineName}
      </ThemedText>
      <Pressable
        role="button"
        aria-label={`Resume ${routineName}`}
        style={styles.button}
        onPress={() => onResume(runId)}
      >
        <Text style={styles.resume}>Resume</Text>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 54,
    paddingLeft: 20,
    paddingRight: 6,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  paused: { fontFamily: fontFamily.medium, fontSize: 15.5 },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.medium, fontSize: 15.5 },
  button: { justifyContent: 'center', height: 44, paddingHorizontal: 10 },
  resume: { color: colors.focus, fontFamily: fontFamily.semibold, fontSize: 14 },
}));
