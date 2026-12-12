import GripVertical from 'lucide-react-native/icons/grip-vertical';
import { Pressable, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { StepRowLeadProps } from '../step.domain';
import { StepDoneCheckbox } from './StepDoneCheckbox.component';

export function StepRowLead({
  name,
  step,
  canMarkDone,
  height,
  isSelected,
  onToggleSelected,
  onOpenTimeSpent,
}: StepRowLeadProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  if (onToggleSelected !== null) {
    return (
      <Pressable
        role="checkbox"
        aria-label={`Select ${name}`}
        aria-checked={isSelected}
        style={[styles.handle, { height }]}
        onPress={() => onToggleSelected(step.key)}
      >
        <View style={[styles.selectCircle, isSelected && styles.selectedCircle]} />
      </Pressable>
    );
  }

  return (
    <>
      <Sortable.Handle mode={step.status === 'done' ? 'non-draggable' : 'draggable'}>
        <View aria-label={`Move ${name}`} style={[styles.handle, { height }]}>
          <GripVertical
            size={16}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </View>
      </Sortable.Handle>
      <StepDoneCheckbox
        name={name}
        isDone={step.status === 'done'}
        canMarkDone={canMarkDone}
        height={height}
        onPress={() => onOpenTimeSpent(step.key)}
      />
    </>
  );
}

const useStyles = themedStyles(colors => ({
  selectCircle: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: colors.mutedForeground,
    borderRadius: radius.pill,
  },
  selectedCircle: { borderColor: colors.primary, backgroundColor: colors.primary },
  handle: { alignItems: 'center', justifyContent: 'center', width: 28 },
}));
