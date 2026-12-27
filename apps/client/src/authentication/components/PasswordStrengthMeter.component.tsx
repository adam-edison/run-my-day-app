import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius } from '../../theme/theme.domain';
import type { PasswordScore, PasswordStrengthMeterProps } from '../authentication.domain';

const strengthLabels: Record<PasswordScore, string> = {
  0: 'Very weak',
  1: 'Weak',
  2: 'Fair',
  3: 'Strong',
  4: 'Very strong',
};

const segmentScores: PasswordScore[] = [0, 1, 2, 3, 4];

const noScore = -1;

export function PasswordStrengthMeter({ score }: PasswordStrengthMeterProps) {
  const styles = useStyles();
  const filledScore = score ?? noScore;
  const label = score === null ? 'Strength' : strengthLabels[score];
  const spokenLabel = score === null ? 'Strength' : `Strength: ${label}`;

  return (
    <View role="img" aria-label={spokenLabel} accessible style={styles.meter}>
      <View style={styles.segments} aria-hidden>
        {segmentScores.map(segmentScore => (
          <View
            key={segmentScore}
            style={[styles.segment, segmentScore <= filledScore && styles.filledSegment]}
          />
        ))}
      </View>
      <ThemedText variant="muted" style={styles.label}>
        {label}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  meter: { flexDirection: 'row', alignItems: 'center', gap: 3, marginVertical: 1 },
  segments: { flex: 1, flexDirection: 'row', gap: 3 },
  segment: { flex: 1, height: 5, borderRadius: radius.base, backgroundColor: colors.border },
  filledSegment: { backgroundColor: colors.primary },
  label: { width: 92, textAlign: 'right', fontSize: fontSize.caption },
}));
