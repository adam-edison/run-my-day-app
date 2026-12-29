import { useState } from 'react';

import { TimeZoneSheet } from '../../day-and-time/components/TimeZoneSheet.component';
import { ChoiceRowButton } from '../../form/components/ChoiceRowButton.component';
import type { DueTimeZoneRowProps } from '../due.domain';

export function DueTimeZoneRow({
  valueText,
  selectedValue,
  readOptions,
  buttonRef,
  canEdit,
  onChoose,
}: DueTimeZoneRowProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <ChoiceRowButton
        label="Time zone"
        valueText={valueText}
        buttonRef={buttonRef}
        popup="dialog"
        isOpen={isOpen}
        isDisabled={!canEdit}
        onPress={() => setIsOpen(true)}
      />
      <TimeZoneSheet
        options={isOpen ? readOptions() : []}
        selectedValue={selectedValue}
        isOpen={isOpen}
        onChoose={onChoose}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
