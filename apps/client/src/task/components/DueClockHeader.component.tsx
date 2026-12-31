import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius, spacing } from '../../theme/theme.domain';
import type { DueClockHeaderProps } from '../due-clock.domain';

const headerFontSize = 34;

export function DueClockHeader({ view, mode, onChangeMode }: DueClockHeaderProps) {
  const styles = useStyles();
  const nowHour = view.hasTime ? `, now ${view.hourText}` : '';
  const nowMinute = view.hasTime ? `, now ${view.minuteText}` : '';

  return (
    <View style={styles.header}>
      <Pressable
        role="button"
        aria-label={`Choose the hour${nowHour}`}
        aria-pressed={mode === 'hour'}
        style={[styles.part, mode === 'hour' && styles.chosenPart]}
        onPress={() => onChangeMode('hour')}
      >
        <Text style={[styles.text, mode === 'hour' && styles.chosenText]}>{view.hourText}</Text>
      </Pressable>
      <Text style={styles.text}>:</Text>
      <Pressable
        role="button"
        aria-label={`Choose the minute${nowMinute}`}
        aria-pressed={mode === 'minute'}
        disabled={!view.hasTime}
        style={[styles.part, mode === 'minute' && styles.chosenPart]}
        onPress={() => onChangeMode('minute')}
      >
        <Text style={[styles.text, mode === 'minute' && styles.chosenText]}>{view.minuteText}</Text>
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
  part: { paddingHorizontal: spacing.md, borderRadius: radius.base },
  chosenPart: { backgroundColor: colors.primary },
  chosenText: { color: colors.primaryForeground },
  text: { color: colors.foreground, fontFamily: fontFamily.semibold, fontSize: headerFontSize },
}));
