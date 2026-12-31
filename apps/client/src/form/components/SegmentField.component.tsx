import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { SegmentFieldProps } from '../segment.domain';

export function SegmentField<Value extends string>({
  label,
  choices,
  chosenValue,
  onChoose,
}: SegmentFieldProps<Value>) {
  const styles = useStyles();

  return (
    <View role="radiogroup" aria-label={label} style={styles.segment}>
      {choices.map(choice => {
        const isChosen = choice.value === chosenValue;
        return (
          <Pressable
            key={choice.value}
            role="radio"
            aria-label={choice.label}
            aria-checked={isChosen}
            style={[styles.choice, isChosen && styles.chosenChoice]}
            onPress={() => onChoose(choice.value)}
          >
            <Text style={[styles.text, isChosen && styles.chosenText]}>{choice.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  segment: {
    flexDirection: 'row',
    gap: 3,
    height: 42,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
  },
  choice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.checkbox,
  },
  chosenChoice: { backgroundColor: colors.now },
  text: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
  },
  chosenText: { color: colors.foreground, fontFamily: fontFamily.semibold },
}));
