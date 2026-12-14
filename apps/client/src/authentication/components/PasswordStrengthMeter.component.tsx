import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { PasswordScore, PasswordStrengthMeterProps } from '../authentication.domain';

const strengthLabels: Record<PasswordScore, string> = {
  0: 'Very weak',
  1: 'Weak',
  2: 'Fair',
  3: 'Strong',
  4: 'Very strong',
};

const segmentScores: PasswordScore[] = [0, 1, 2, 3, 4];

const lowestStrongScore = 3;

export function PasswordStrengthMeter({ score }: PasswordStrengthMeterProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const fillColor = score < lowestStrongScore ? colors.destructive : colors.primary;

  return (
    <View style={styles.meter}>
      <View style={styles.segments} aria-hidden>
        {segmentScores.map(segmentScore => (
          <View
            key={segmentScore}
            style={[styles.segment, segmentScore <= score && { backgroundColor: fillColor }]}
          />
        ))}
      </View>
      <ThemedText variant="muted">{`Strength: ${strengthLabels[score]}`}</ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  meter: { gap: spacing.xs },
  segments: { flexDirection: 'row', gap: spacing.xs },
  segment: { flex: 1, height: 4, borderRadius: radius.pill, backgroundColor: colors.border },
}));
