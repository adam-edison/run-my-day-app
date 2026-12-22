import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { ToggleChoicesProps } from '../list-query.domain';

export function ToggleChoices({ label, values, choices, onChange }: ToggleChoicesProps) {
  const styles = useStyles();

  return (
    <View role="group" aria-label={label} style={styles.choices}>
      {choices.map(choice => {
        const isOn = values.includes(choice.value);
        return (
          <Pressable
            key={choice.value}
            role="button"
            aria-label={choice.label}
            aria-pressed={isOn}
            style={[styles.choice, isOn && styles.chosen]}
            onPress={() =>
              onChange(
                isOn ? values.filter(value => value !== choice.value) : [...values, choice.value]
              )
            }
          >
            <Text style={[styles.text, isOn && styles.chosenText]} numberOfLines={1}>
              {choice.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, maxWidth: '100%' },
  choice: {
    height: 32,
    maxWidth: '100%',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  chosen: { backgroundColor: colors.accent, borderColor: colors.accent },
  text: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
  chosenText: { color: colors.accentForeground },
}));
