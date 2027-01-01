import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { useState } from 'react';

import { SettingValueButton } from '../../form/components/SettingValueButton.component';
import type { BlocksCalendarsRowProps } from '../calendar.domain';
import { toBlocksCalendarsText } from '../calendar.messages';
import { BlocksCalendarsSheet } from './BlocksCalendarsSheet.component';

export function BlocksCalendarsRow({ isDisabled, ...sheetProps }: BlocksCalendarsRowProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <SettingValueButton
        icon={RefreshCw}
        label="Blocks calendars"
        valueText={toBlocksCalendarsText(sheetProps.status, sheetProps.chosenIds)}
        popup="dialog"
        isOpen={isOpen}
        isDisabled={isDisabled}
        onPress={() => setIsOpen(true)}
      />
      <BlocksCalendarsSheet
        {...sheetProps}
        isDisabled={isDisabled}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
