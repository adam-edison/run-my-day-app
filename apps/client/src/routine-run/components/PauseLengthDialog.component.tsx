import { useState } from 'react';

import { Dialog } from '../../layout/components/Dialog.component';
import type { PauseLengthDialogProps } from '../routine-run.domain';
import { PauseLengthEntry } from './PauseLengthEntry.component';

export function PauseLengthDialog({ isOpen, onChoose, onClose }: PauseLengthDialogProps) {
  const [isShown, setIsShown] = useState(false);

  return (
    <Dialog
      title="Pause for"
      isOpen={isOpen}
      onShow={() => setIsShown(true)}
      onDismiss={() => setIsShown(false)}
      onClose={onClose}
    >
      <PauseLengthEntry isShown={isShown} onChoose={onChoose} />
    </Dialog>
  );
}
