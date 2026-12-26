import Circle from 'lucide-react-native/icons/circle';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import { Pressable, StyleSheet } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { StepDoneCheckboxProps } from '../step.domain';
import { stepRowHeight } from '../step-list-row.domain';

export function StepDoneCheckbox({ name, isDone, canMarkDone, onPress }: StepDoneCheckboxProps) {
  const colors = useThemeColors();
  const DoneIcon = isDone ? CircleCheck : Circle;
  const isDisabled = !canMarkDone || isDone;

  return (
    <Pressable
      role="checkbox"
      aria-label={isDone ? `${name} done` : `Mark ${name} done`}
      aria-checked={isDone}
      disabled={isDisabled}
      pointerEvents={isDisabled ? 'none' : 'auto'}
      style={styles.checkbox}
      onPress={onPress}
    >
      <DoneIcon
        size={19}
        color={isDone ? colors.foreground : colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  checkbox: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: stepRowHeight - 1,
    marginHorizontal: -4,
  },
});
