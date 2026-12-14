import CalendarDays from 'lucide-react-native/icons/calendar-days';
import { useState } from 'react';

import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import type { RepeatEndsFieldsProps } from '../repeat.domain';
import { RepeatEndDateDialog } from './RepeatEndDateDialog.component';

export function RepeatEndsInputs({ repeat, canEdit, onChangeRepeat }: RepeatEndsFieldsProps) {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  if (repeat.ends === 'onDate') {
    return (
      <>
        <FormField
          label="End date"
          isLabelShown={false}
          placeholder="End date, YYYY-MM-DD"
          value={repeat.endDate}
          editable={canEdit}
          onChangeText={endDate => onChangeRepeat({ ...repeat, endDate })}
          trailing={
            <IconButton
              label="Open the end date picker"
              icon={CalendarDays}
              isSkippedByTab
              disabled={!canEdit}
              onPress={() => setIsCalendarOpen(true)}
            />
          }
        />
        {isCalendarOpen && (
          <RepeatEndDateDialog
            endDate={repeat.endDate}
            canEdit={canEdit}
            onChooseDate={endDate => onChangeRepeat({ ...repeat, endDate })}
            onClose={() => setIsCalendarOpen(false)}
          />
        )}
      </>
    );
  }

  if (repeat.ends === 'afterCount') {
    return (
      <FormField
        label="Times left"
        isLabelShown={false}
        placeholder="Times left"
        value={repeat.endCount}
        keyboardType="number-pad"
        editable={canEdit}
        onChangeText={endCount => onChangeRepeat({ ...repeat, endCount })}
      />
    );
  }

  return null;
}
