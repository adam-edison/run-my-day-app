import { toDraftRepeatText } from '@run-my-day/core/task';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Clock from 'lucide-react-native/icons/clock';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useUserToday } from '../hooks/use-user-today.hook';
import type { DueFieldsProps } from '../task.domain';
import { DuePicker } from './DuePicker.component';
import { DueTimeList } from './DueTimeList.component';

export function DueFields(props: DueFieldsProps) {
  const { due, dueDateError, dueTimeError, repeat, canEdit, onChangeDue } = props;
  const userToday = useUserToday();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isTimeListOpen, setIsTimeListOpen] = useState(false);
  const repeatText = repeat.preset === 'none' ? '' : toDraftRepeatText(repeat, due.date);

  return (
    <View style={styles.section}>
      <View style={styles.fields}>
        <View style={styles.field}>
          <FormField
            label="Due date"
            placeholder="YYYY-MM-DD"
            value={due.date}
            errorMessage={dueDateError}
            isRequired={false}
            editable={canEdit}
            onChangeText={date => onChangeDue({ ...due, date })}
            trailing={
              <IconButton
                label="Open the date picker"
                icon={CalendarDays}
                isSkippedByTab
                onPress={() => setIsPickerOpen(!isPickerOpen)}
              />
            }
          />
        </View>
        <View style={styles.field}>
          <FormField
            label="Due time"
            placeholder="HH:MM"
            value={due.time}
            errorMessage={dueTimeError}
            isRequired={false}
            editable={canEdit}
            onChangeText={time => onChangeDue({ ...due, time })}
            trailing={
              <IconButton
                label="Open the time list"
                icon={Clock}
                isSkippedByTab
                onPress={() => setIsTimeListOpen(!isTimeListOpen)}
              />
            }
          />
        </View>
      </View>
      {isTimeListOpen && (
        <DueTimeList
          time={due.time}
          canEdit={canEdit}
          onChooseTime={time => {
            setIsTimeListOpen(false);
            onChangeDue({ ...due, time });
          }}
        />
      )}
      {isPickerOpen ? (
        <DuePicker
          {...props}
          dueDate={due.date}
          userToday={userToday}
          onClose={() => setIsPickerOpen(false)}
        />
      ) : (
        repeatText !== '' && <ThemedText variant="muted">{`Repeats: ${repeatText}`}</ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { flexGrow: 1, flexBasis: 160 },
});
