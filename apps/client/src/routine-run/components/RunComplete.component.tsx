import { Button } from '../../form/components/Button.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { RunCompleteProps } from '../routine-run.domain';

export function RunComplete({ routineName, hasPlayed, onLeave }: RunCompleteProps) {
  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        {routineName} complete
      </ThemedText>
      {!hasPlayed && <ThemedText variant="muted">No task in this routine plays now.</ThemedText>}
      <Button title="Back to routines" variant="primary" onPress={onLeave} />
    </Card>
  );
}
