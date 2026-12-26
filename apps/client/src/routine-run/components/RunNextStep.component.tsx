import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { RunNextStepProps } from '../routine-run.domain';

export function RunNextStep({ nextStep, onPress }: RunNextStepProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Pressable role="button" style={styles.row} onPress={onPress}>
      {nextStep !== undefined && (
        <ThemedText variant="muted" style={styles.next}>
          Next
        </ThemedText>
      )}
      <ThemedText numberOfLines={1} style={styles.name}>
        {nextStep?.stepTitle ?? 'All steps'}
      </ThemedText>
      <ChevronRight
        size={18}
        color={colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
    </Pressable>
  );
}

const useStyles = themedStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 54,
    paddingLeft: 20,
    paddingRight: 16,
  },
  next: { fontFamily: fontFamily.medium, fontSize: 15.5 },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.medium, fontSize: 15.5 },
}));
