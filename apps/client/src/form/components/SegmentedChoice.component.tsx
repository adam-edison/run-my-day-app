import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius } from '../../theme/theme.domain';
import type { SegmentedChoiceProps } from '../form.domain';

export function SegmentedChoice<Value extends string>({
  label,
  choices,
  selectedValue,
  onChoose,
}: SegmentedChoiceProps<Value>) {
  const styles = useStyles();

  return (
    <View role="radiogroup" aria-label={label} style={styles.box}>
      {choices.map(({ value, label: text }) => {
        const isChosen = value === selectedValue;
        return (
          <Pressable
            key={value}
            role="radio"
            aria-label={text}
            aria-checked={isChosen}
            style={[styles.choice, isChosen && styles.chosen]}
            onPress={() => onChoose(value)}
          >
            <Text numberOfLines={1} style={[styles.text, isChosen && styles.chosenText]}>
              {text}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  box: {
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
