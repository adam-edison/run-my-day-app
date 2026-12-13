import { dueTimeChoices } from '@run-my-day/core/task';
import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { DueTimeListProps } from '../repeat.domain';

export function DueTimeList({ time, canEdit, onChooseTime }: DueTimeListProps) {
  const styles = useStyles();

  return (
    <View role="radiogroup" aria-label="Due times">
      {dueTimeChoices.map(choice => (
        <Pressable
          key={choice}
          role="radio"
          aria-checked={choice === time}
          disabled={!canEdit}
          style={[styles.choice, choice === time && styles.chosenChoice]}
          onPress={() => onChooseTime(choice)}
        >
          <Text style={styles.text}>{choice}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  choice: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.row },
  chosenChoice: { backgroundColor: colors.accent },
  text: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.body },
}));
