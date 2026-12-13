import { dueTimeChoices } from '@run-my-day/core/task';
import { Pressable, ScrollView, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { DueTimeListProps } from '../repeat.domain';

export function DueTimeList({ time, canEdit, onChooseTime }: DueTimeListProps) {
  const styles = useStyles();

  return (
    <ScrollView role="radiogroup" aria-label="Due times" style={styles.list}>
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
    </ScrollView>
  );
}

const useStyles = themedStyles(colors => ({
  list: {
    maxHeight: 220,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  choice: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  chosenChoice: { backgroundColor: colors.accent },
  text: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.body },
}));
