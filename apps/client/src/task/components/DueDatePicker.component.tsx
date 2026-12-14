import type { DueDatePickerProps } from '../due.domain';
import { DueCalendar } from './DueCalendar.component';
import { DueShortcuts } from './DueShortcuts.component';

export function DueDatePicker({ onChooseShortcut, ...calendar }: DueDatePickerProps) {
  return (
    <>
      <DueShortcuts canEdit={calendar.canEdit} onChooseShortcut={onChooseShortcut} />
      <DueCalendar {...calendar} />
    </>
  );
}
