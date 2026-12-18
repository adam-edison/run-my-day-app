import IterationCw from 'lucide-react-native/icons/iteration-cw';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { StepLoopButtonProps } from '../step.domain';
import { StepActionButton } from './StepActionButton.component';

export function StepLoopButton({ name, loopCount, canEdit, onPress }: StepLoopButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const loopText = loopCount === 1 ? '1 loop' : `${loopCount} loops`;

  return (
    <StepActionButton
      label={`Change the loop count of ${name}, ${loopText}`}
      canEdit={canEdit}
      onPress={onPress}
    >
      <IterationCw
        size={18}
        color={colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
      {loopCount > 1 && (
        <ThemedText variant="muted" style={styles.count}>
          {`× ${loopCount}`}
        </ThemedText>
      )}
    </StepActionButton>
  );
}

const useStyles = themedStyles(() => ({
  count: { fontSize: fontSize.caption },
}));
