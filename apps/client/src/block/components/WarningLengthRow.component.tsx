import { formatEstimate } from '@run-my-day/core/task';
import { useState } from 'react';

import { SettingValueRow } from '../../layout/components/SettingValueRow.component';
import type { WarningLengthRowProps } from '../block.domain';
import { WarningLengthDialog } from './WarningLengthDialog.component';

export function WarningLengthRow({ warningSeconds, canEdit, onChange }: WarningLengthRowProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <SettingValueRow
        label="How long before"
        value={formatEstimate(warningSeconds)}
        canEdit={canEdit}
        onPress={() => setIsOpen(true)}
      />
      {isOpen && (
        <WarningLengthDialog
          warningSeconds={warningSeconds}
          onSave={seconds => {
            setIsOpen(false);
            onChange(seconds);
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
