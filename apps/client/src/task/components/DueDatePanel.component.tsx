import { isCalendarDate } from '@run-my-day/core/task';
import { useState } from 'react';

import { useUserToday } from '../hooks/use-user-today.hook';
import type { DueFieldsProps } from '../task.domain';
import { DuePicker } from './DuePicker.component';
import { RepeatCustomPage } from './RepeatCustomPage.component';

export function DueDatePanel(props: DueFieldsProps) {
  const { due } = props;
  const userToday = useUserToday();
  const [isCustomShown, setIsCustomShown] = useState(false);

  if (isCustomShown) {
    const focusDate = isCalendarDate(due.date) ? due.date : userToday.today;
    return (
      <RepeatCustomPage
        {...props}
        dueDate={due.date}
        focusDate={focusDate}
        today={userToday.today}
        firstDayOfWeek={userToday.firstDayOfWeek}
        onBack={() => setIsCustomShown(false)}
      />
    );
  }

  return (
    <DuePicker
      {...props}
      dueDate={due.date}
      userToday={userToday}
      onEditCustom={() => setIsCustomShown(true)}
    />
  );
}
