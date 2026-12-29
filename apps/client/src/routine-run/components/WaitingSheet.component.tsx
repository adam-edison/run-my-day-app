import { View } from 'react-native';

import { Sheet } from '../../layout/components/Sheet.component';
import type { WaitingSheetProps } from '../routine-run.domain';
import { WaitingSheetRow } from './WaitingSheetRow.component';

export function WaitingSheet({ steps, now, isOpen, onExtend, onClose }: WaitingSheetProps) {
  return (
    <Sheet title="Waiting" closeLabel="Close Waiting" isOpen={isOpen} onClose={onClose}>
      <View role="list" aria-label="Steps in the background">
        {steps.map(step => (
          <WaitingSheetRow key={step.id} step={step} now={now} onExtend={onExtend} />
        ))}
      </View>
    </Sheet>
  );
}
