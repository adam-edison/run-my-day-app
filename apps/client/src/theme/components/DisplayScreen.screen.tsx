import { themeChoices } from '@run-my-day/core/theme';
import { Pressable, View } from 'react-native';

import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { cardPadding } from '../../layout/layout.domain';
import { useThemeChoice } from '../hooks/use-theme-choice.hook';
import { themedStyles } from '../themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight } from '../theme.domain';
import { themeLabels } from '../theme.messages';
import { ThemedText } from './ThemedText.component';

export function DisplayScreen() {
  const styles = useStyles();
  const { choice, choose } = useThemeChoice();

  useScreenTitleNote({ text: 'Settings', place: 'above' });

  return (
    <View style={styles.row}>
      <ThemedText style={styles.label}>Theme</ThemedText>
      <View role="group" aria-label="Theme" style={styles.options}>
        {themeChoices.map(option => {
          const isChosen = option === choice;
          return (
            <Pressable
              key={option}
              role="button"
              aria-pressed={isChosen}
              style={styles.pressArea}
              onPress={() => choose(option)}
            >
              <View style={[styles.option, isChosen && styles.chosenOption]}>
                <ThemedText
                  numberOfLines={1}
                  style={[styles.optionLabel, isChosen && styles.chosenOptionLabel]}
                >
                  {themeLabels[option]}
                </ThemedText>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: rowMinHeight,
    paddingLeft: cardPadding,
    paddingRight: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  label: { flex: 1, minWidth: 0, fontSize: fontSize.button },
  options: { flexDirection: 'row', gap: 6 },
  pressArea: { justifyContent: 'center', height: 44 },
  option: {
    justifyContent: 'center',
    height: 32,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  chosenOption: { borderColor: colors.foreground },
  optionLabel: { fontFamily: fontFamily.medium, fontSize: 13.5 },
  chosenOptionLabel: { fontFamily: fontFamily.semibold },
}));
