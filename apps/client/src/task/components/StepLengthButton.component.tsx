import { formatEstimate } from '@run-my-day/core/task';
import { Pressable } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius, spacing } from '../../theme/theme.domain';
import type { StepLengthButtonProps } from '../task.domain';

export function StepLengthButton({
  name,
  estimateSeconds,
  canEdit,
  height,
  onPress,
}: StepLengthButtonProps) {
  const styles = useStyles();
  const estimate = formatEstimate(estimateSeconds);

  return (
    <Pressable
      role="button"
      aria-label={`Change the length of ${name}, ${estimate}`}
      disabled={!canEdit}
      style={[styles.button, { height }]}
      onPress={onPress}
    >
      <ThemedText variant="muted" style={styles.estimate}>
        {estimate}
      </ThemedText>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
  },
  estimate: { fontSize: fontSize.caption },
}));
