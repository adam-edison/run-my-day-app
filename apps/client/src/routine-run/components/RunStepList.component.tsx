import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunStepListProps } from '../routine-run.domain';
import { RunStepRows } from './RunStepRows.component';

export function RunStepList({ routineName, steps, currentIndex }: RunStepListProps) {
  const styles = useStyles();

  return (
    <Card style={styles.card}>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        {routineName}
      </ThemedText>
      <RunStepRows routineName={routineName} steps={steps} currentIndex={currentIndex} />
    </Card>
  );
}

const useStyles = themedStyles(() => ({
  card: { width: 340, gap: spacing.md },
}));
