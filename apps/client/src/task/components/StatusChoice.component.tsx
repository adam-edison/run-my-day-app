import { taskStatusLabels, taskStatusSchema } from '@run-my-day/core/task';
import { Pressable, Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { StatusChoiceProps } from '../task.domain';

export function StatusChoice({ status, canEdit, onChangeStatus }: StatusChoiceProps) {
  const styles = useStyles();

  return (
    <View style={styles.section}>
      <ThemedText variant="label">Status</ThemedText>
      <View role="radiogroup" aria-label="Status" style={styles.options}>
        {taskStatusSchema.options.map(option => {
          const isChosen = option === status;
          const isDisabled = !canEdit || status === 'done' || option === 'done';

          return (
            <Pressable
              key={option}
              role="radio"
              aria-label={taskStatusLabels[option]}
              aria-checked={isChosen}
              disabled={isDisabled}
              style={[
                styles.option,
                isChosen && styles.chosenOption,
                isDisabled && !isChosen && styles.disabledOption,
              ]}
              onPress={() => {
                if (option !== 'done') {
                  onChangeStatus(option);
                }
              }}
            >
              <Text style={[styles.optionText, isChosen && styles.chosenText]}>
                {taskStatusLabels[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {status !== 'done' && (
        <ThemedText variant="muted">
          A task becomes Done when each of its steps is done or skipped, and at least one is done.
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  section: { gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    justifyContent: 'center',
    height: 36,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  chosenOption: { borderColor: colors.primary, backgroundColor: colors.primary },
  disabledOption: { opacity: 0.5 },
  optionText: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
  chosenText: { color: colors.primaryForeground },
}));
