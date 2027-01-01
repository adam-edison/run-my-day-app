import { Sheet } from '../../layout/components/Sheet.component';
import type { CalendarMonthSheetProps } from '../due.domain';
import { useCalendarMonthList } from '../hooks/use-calendar-month-list.hook';
import { CalendarChoices } from './CalendarChoices.component';

export function CalendarMonthSheet({ isOpen, ...input }: CalendarMonthSheetProps) {
  const { title, choices, isShown, show, choose, close } = useCalendarMonthList(input);

  return (
    <Sheet title={title} isOpen={isOpen} onShow={show} onClose={close}>
      <CalendarChoices
        key={title}
        label={title}
        choices={choices}
        canFocus={isShown}
        onChoose={choose}
      />
    </Sheet>
  );
}
