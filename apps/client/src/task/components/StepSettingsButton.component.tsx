import Hourglass from 'lucide-react-native/icons/hourglass';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { StepSettingsButtonProps } from '../step.domain';
import { StepActionButton } from './StepActionButton.component';

const ICON_SIZE = 18;

export function StepSettingsButton({
  name,
  waitForDone,
  canEdit,
  onPress,
}: StepSettingsButtonProps) {
  const colors = useThemeColors();
  const waiting = waitForDone ? ', waits for done' : '';

  return (
    <StepActionButton
      label={`Step settings of ${name}${waiting}`}
      canEdit={canEdit}
      onPress={onPress}
    >
      <SlidersHorizontal
        size={ICON_SIZE}
        color={colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
      {waitForDone && (
        <Hourglass
          size={ICON_SIZE}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      )}
    </StepActionButton>
  );
}
