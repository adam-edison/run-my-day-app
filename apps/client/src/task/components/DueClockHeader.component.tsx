import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius, spacing } from '../../theme/theme.domain';
import type { DueClockHeaderProps } from '../repeat.domain';

const headerFontSize = 36;

export function DueClockHeader({ view, mode, onChangeMode }: DueClockHeaderProps) {
  const styles = useStyles();
  const [hour, minute] = view.hasTime ? view.time.split(':') : ['--', '--'];

  return (
    <View style={styles.header}>
      <Pressable
        role="button"
        aria-label="Choose the hour"
        aria-pressed={mode === 'hour'}
        style={[styles.part, mode === 'hour' && styles.chosenPart]}
        onPress={() => onChangeMode('hour')}
      >
        <Text style={styles.text}>{hour}</Text>
      </Pressable>
      <Text style={styles.text}>:</Text>
      <Pressable
        role="button"
        aria-label="Choose the minute"
        aria-pressed={mode === 'minute'}
        disabled={!view.hasTime}
        style={[styles.part, mode === 'minute' && styles.chosenPart]}
        onPress={() => onChangeMode('minute')}
      >
        <Text style={styles.text}>{minute}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  part: { paddingHorizontal: spacing.md, borderRadius: radius.row },
  chosenPart: { backgroundColor: colors.accent },
  text: { color: colors.foreground, fontFamily: fontFamily.semibold, fontSize: headerFontSize },
}));
