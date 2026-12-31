import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import type { SegmentedChoiceProps } from '../form.domain';
import { ChoiceSegment } from './ChoiceSegment.component';

export function SegmentedChoice<Value extends string>({
  label,
  choices,
  chosenValue,
  onChoose,
}: SegmentedChoiceProps<Value>) {
  const styles = useStyles();

  return (
    <View role="radiogroup" aria-label={label} style={styles.choices}>
      {choices.map(choice => (
        <ChoiceSegment
          key={choice.value}
          label={choice.label}
          isChosen={choice.value === chosenValue}
          onChoose={() => onChoose(choice.value)}
        />
      ))}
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
}));
