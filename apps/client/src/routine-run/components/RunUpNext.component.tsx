import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunUpNextProps } from '../routine-run.domain';

export function RunUpNext({ routineName, nextStep }: RunUpNextProps) {
  const styles = useStyles();
  const upNext = nextStep === undefined ? 'Last step' : `Up next: ${nextStep.stepTitle}`;

  return (
    <Card role="region" aria-label="Up next" style={styles.card}>
      <ThemedText variant="label">{routineName}</ThemedText>
      <ThemedText variant="muted">{upNext}</ThemedText>
    </Card>
  );
}

const useStyles = themedStyles(() => ({
  card: { gap: spacing.xxs, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl },
}));
