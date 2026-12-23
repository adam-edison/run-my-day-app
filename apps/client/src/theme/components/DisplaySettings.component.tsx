import { type ThemeChoice, themeChoices } from '@run-my-day/core/theme';
import type { PropsWithChildren } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '../../layout/components/Card.component';
import { useThemeChoice } from '../hooks/use-theme-choice.hook';
import { themedStyles } from '../themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../theme.domain';
import { ThemedText } from './ThemedText.component';

const themeLabels: Record<ThemeChoice, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

export function DisplaySettings({ children }: PropsWithChildren) {
  const styles = useStyles();
  const { choice, choose } = useThemeChoice();

  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Display
      </ThemedText>
      <View style={styles.field}>
        <ThemedText variant="label">Theme</ThemedText>
        <View role="group" aria-label="Theme" style={styles.options}>
          {themeChoices.map(option => {
            const isChosen = option === choice;
            return (
              <Pressable
                key={option}
                role="button"
                aria-pressed={isChosen}
                style={[styles.option, isChosen && styles.chosenOption]}
                onPress={() => choose(option)}
              >
                <Text
                  style={[styles.optionLabel, isChosen && styles.chosenOptionLabel]}
                  numberOfLines={1}
                >
                  {themeLabels[option]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {children}
    </Card>
  );
}

const optionHeight = 40;

const useStyles = themedStyles(colors => ({
  field: { gap: spacing.md },
  options: {
    flexDirection: 'row',
    gap: spacing.xxs,
    padding: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.keyHint,
  },
  option: {
    flex: 1,
    height: optionHeight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  chosenOption: { backgroundColor: colors.card },
  optionLabel: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
  },
  chosenOptionLabel: { color: colors.foreground, fontFamily: fontFamily.semibold },
}));
