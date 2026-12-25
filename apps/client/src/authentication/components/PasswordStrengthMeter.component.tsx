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

const lowestFairScore = 2;

const noScore = -1;

export function PasswordStrengthMeter({ score }: PasswordStrengthMeterProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const filledScore = score ?? noScore;
  const fillColor = filledScore < lowestFairScore ? colors.destructive : colors.primary;
  const label = score === null ? 'Strength:' : `Strength: ${strengthLabels[score]}`;

  return (
    <View style={styles.meter}>
      <View style={styles.segments} aria-hidden>
        {segmentScores.map(segmentScore => (
          <View
            key={segmentScore}
            style={[styles.segment, segmentScore <= filledScore && { backgroundColor: fillColor }]}
          />
        ))}
      </View>
      <ThemedText variant="muted">{label}</ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  meter: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  segments: { flex: 1, flexDirection: 'row', gap: spacing.xs },
  segment: { flex: 1, height: 4, borderRadius: radius.base, backgroundColor: colors.border },
}));
