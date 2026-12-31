import {
  automaticTimeZone,
  type DayAndTimeDraft,
  type TimeZoneOption,
} from '@run-my-day/core/day-and-time-screen';
import MonitorSmartphone from 'lucide-react-native/icons/monitor-smartphone';
import { useState } from 'react';

import { SettingValueButton } from '../../form/components/SettingValueButton.component';
import type { TimeZoneRowProps } from '../day-and-time.domain';
import { TimeZoneSheet } from './TimeZoneSheet.component';

export function TimeZoneRow({ options, draft, isDisabled, onChoose }: TimeZoneRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedValue = toSelectedTimeZone(draft, options);
  const selected = options.find(option => option.timeZone === selectedValue);

  return (
    <>
      <SettingValueButton
        icon={MonitorSmartphone}
        label="Time zone"
        valueText={selected?.label ?? 'Choose a time zone'}
        popup="dialog"
        isOpen={isOpen}
        isDisabled={isDisabled}
        onPress={() => setIsOpen(true)}
      />
      <TimeZoneSheet
        options={options}
        selectedValue={selectedValue}
        isOpen={isOpen}
        onChoose={onChoose}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}

function toSelectedTimeZone(draft: DayAndTimeDraft, options: TimeZoneOption[]): string | null {
  const followsDevice = options.some(option => option.timeZone === automaticTimeZone);
  const isAutomatic =
    draft.timeZoneMode === 'automatic' && draft.timeZone !== null && followsDevice;
  return isAutomatic ? automaticTimeZone : draft.timeZone;
}
