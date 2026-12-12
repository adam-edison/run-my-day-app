import Circle from 'lucide-react-native/icons/circle';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import { Pressable, StyleSheet } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { StepDoneCheckboxProps } from '../step.domain';

export function StepDoneCheckbox({
  name,
  isDone,
  canMarkDone,
  height,
  onPress,
}: StepDoneCheckboxProps) {
  const colors = useThemeColors();
  const DoneIcon = isDone ? CircleCheck : Circle;

  return (
    <Pressable
      role="checkbox"
      aria-label={isDone ? `${name} done` : `Mark ${name} done`}
      aria-checked={isDone}
      disabled={!canMarkDone || isDone}
      style={[styles.checkbox, { height }]}
      onPress={onPress}
    >
      <DoneIcon
        size={20}
        color={isDone ? colors.accentForeground : colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  checkbox: { alignItems: 'center', justifyContent: 'center', width: 28 },
});
