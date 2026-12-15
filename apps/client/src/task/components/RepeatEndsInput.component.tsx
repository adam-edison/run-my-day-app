import CalendarDays from 'lucide-react-native/icons/calendar-days';

import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import type { RepeatEndsFieldProps } from '../repeat.domain';
import { RepeatEndDateDialog } from './RepeatEndDateDialog.component';

export function RepeatEndsInput({
  ends,
  error,
  calendar,
  canEdit,
  onChangeDate,
  onChangeCount,
}: RepeatEndsFieldProps) {
  if (ends.choice === 'onDate') {
    return (
      <>
        <FormField
          label="End date"
          isLabelShown={false}
          placeholder="End date, YYYY-MM-DD"
          value={ends.date}
          errorMessage={error}
          isRequired={false}
          editable={canEdit}
          onChangeText={onChangeDate}
          trailing={
            <IconButton
              label="Open the end date calendar"
              icon={CalendarDays}
              isSkippedByTab
              disabled={!canEdit}
              onPress={calendar.onOpen}
            />
          }
        />
        {calendar.isOpen && (
          <RepeatEndDateDialog {...calendar} endDate={ends.date} canEdit={canEdit} />
        )}
      </>
    );
  }

  if (ends.choice === 'afterCount') {
    return (
      <FormField
        label="Times left"
        isLabelShown={false}
        placeholder="Times left"
        value={ends.count}
        errorMessage={error}
        isRequired={false}
        keyboardType="number-pad"
        editable={canEdit}
        onChangeText={onChangeCount}
      />
    );
  }

  return null;
}
