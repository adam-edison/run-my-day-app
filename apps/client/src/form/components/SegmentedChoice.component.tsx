import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius } from '../../theme/theme.domain';
import type { SegmentedChoiceProps } from '../form.domain';

export function SegmentedChoice<Value extends string>({
  label,
  choices,
  chosenValue,
  onChoose,
}: SegmentedChoiceProps<Value>) {
  const styles = useStyles();

  return (
    <View role="radiogroup" aria-label={label} style={styles.choices}>
      {choices.map(({ value, label: choiceLabel }) => {
        const isChosen = value === chosenValue;
        return (
          <Pressable
            key={value}
            role="radio"
            aria-checked={isChosen}
            style={[styles.choice, isChosen && styles.chosen]}
            onPress={() => onChoose(value)}
          >
            <Text style={[styles.text, isChosen && styles.chosenText]} numberOfLines={1}>
              {choiceLabel}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  choices: {
    flexDirection: 'row',
    gap: 3,
    height: 42,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
  },
  choice: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 3 },
  chosen: { backgroundColor: colors.now },
  text: { color: colors.mutedForeground, fontFamily: fontFamily.medium, fontSize: 14.5 },
  chosenText: { color: colors.foreground, fontFamily: fontFamily.semibold },
}));
