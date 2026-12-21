import { Button } from '../../form/components/Button.component';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { RunStoppedProps } from '../routine-run.domain';

export function RunStopped({ routineName, onLeave }: RunStoppedProps) {
  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        {routineName} stopped
      </ThemedText>
      <Button title="Back to routines" variant="primary" onPress={onLeave} />
    </Card>
  );
}
