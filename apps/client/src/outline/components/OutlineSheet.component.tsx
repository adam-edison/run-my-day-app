import { View } from 'react-native';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { Sheet } from '../../layout/components/Sheet.component';
import type { OutlineSheetProps } from '../outline.domain';
import { outlineMessages } from '../outline.messages';
import { OutlineRow } from './OutlineRow.component';

export function OutlineSheet({ isOpen, status, onClose, onRetry, onPressLine }: OutlineSheetProps) {
  return (
    <Sheet
      title={outlineMessages.title}
      closeLabel={outlineMessages.close}
      isOpen={isOpen}
      onClose={onClose}
    >
      <OutlineBody status={status} onRetry={onRetry} onPressLine={onPressLine} />
    </Sheet>
  );
}

function OutlineBody({
  status,
  onRetry,
  onPressLine,
}: Pick<OutlineSheetProps, 'status' | 'onRetry' | 'onPressLine'>) {
  if (status.phase === 'loading') {
    return <PageMessage kind="loading" message={outlineMessages.loading} />;
  }

  if (status.phase === 'failed') {
    return <PageMessage kind="failed" message={outlineMessages.failed} onRetry={onRetry} />;
  }

  return (
    <View role="list" aria-label="Outline">
      {status.lines.map(line => (
        <OutlineRow key={line.key} line={line} onPress={onPressLine} />
      ))}
    </View>
  );
}
