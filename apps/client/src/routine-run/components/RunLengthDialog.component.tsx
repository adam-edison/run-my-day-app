import { useState } from 'react';

import { Dialog } from '../../layout/components/Dialog.component';
import type { RunLengthDialogProps } from '../routine-run.domain';
import { RunLengthEntry } from './RunLengthEntry.component';

export function RunLengthDialog({
  title,
  chooseLabel,
  isOpen,
  onChoose,
  onClose,
}: RunLengthDialogProps) {
  const [isShown, setIsShown] = useState(false);

  return (
    <Dialog
      title={title}
      isOpen={isOpen}
      onShow={() => setIsShown(true)}
      onDismiss={() => setIsShown(false)}
      onClose={onClose}
    >
      <RunLengthEntry chooseLabel={chooseLabel} isShown={isShown} onChoose={onChoose} />
    </Dialog>
  );
}
