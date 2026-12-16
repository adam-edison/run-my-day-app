import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunUpNextProps } from '../routine-run.domain';

const UP_NEXT_COUNT = 3;

export function RunUpNext({ routineName, nextSteps }: RunUpNextProps) {
  const styles = useStyles();
  const titles = nextSteps.slice(0, UP_NEXT_COUNT).map(step => step.stepTitle);
  const upNext = titles.length === 0 ? 'Last step' : `Up next: ${titles.join(', ')}`;

  return (
    <Card role="region" aria-label="Up next" style={styles.card}>
      <ThemedText variant="label">{routineName}</ThemedText>
      <ThemedText variant="muted" numberOfLines={2}>
        {upNext}
      </ThemedText>
    </Card>
  );
}

const useStyles = themedStyles(() => ({
  card: { gap: spacing.xxs, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl },
}));
