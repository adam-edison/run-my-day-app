import { toDraftRepeatText } from '@run-my-day/core/task';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Clock from 'lucide-react-native/icons/clock';
import { type ComponentRef, useRef } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useDueDialog } from '../hooks/use-due-dialog.hook';
import type { DueFieldsProps } from '../task.domain';
import { DueDateDialog } from './DueDateDialog.component';
import { DueTimeDialog } from './DueTimeDialog.component';

export function DueFields(props: DueFieldsProps) {
  const { due, dueDateError, dueTimeError, repeat, canEdit, onChangeDue } = props;
  const dateFieldRef = useRef<ComponentRef<typeof TextInput>>(null);
  const timeFieldRef = useRef<ComponentRef<typeof TextInput>>(null);
  const dialog = useDueDialog({ date: dateFieldRef, time: timeFieldRef });
  const repeatText = repeat.preset === 'none' ? '' : toDraftRepeatText(repeat, due.date);
  const dialogProps = {
    ...props,
    shouldFocusField: dialog.isOpenedByFocus,
    onClose: dialog.close,
  };

  return (
    <View style={styles.section}>
      <View style={styles.fields}>
        <View style={styles.field}>
          <FormField
            ref={dateFieldRef}
            label="Due date"
            placeholder="YYYY-MM-DD"
            value={due.date}
            errorMessage={dueDateError}
            isRequired={false}
            editable={canEdit}
            onFocus={() => dialog.openOnFocus('date')}
            onChangeText={date => onChangeDue({ ...due, date })}
            trailing={
              <IconButton
                label="Open the date picker"
                icon={CalendarDays}
                isSkippedByTab
                onPress={() => dialog.openOnPress('date')}
              />
            }
          />
        </View>
        <View style={styles.field}>
          <FormField
            ref={timeFieldRef}
            label="Due time"
            placeholder="HH:MM"
            value={due.time}
            errorMessage={dueTimeError}
            isRequired={false}
            editable={canEdit}
            onFocus={() => dialog.openOnFocus('time')}
            onChangeText={time => onChangeDue({ ...due, time })}
            trailing={
              <IconButton
                label="Open the time picker"
                icon={Clock}
                isSkippedByTab
                onPress={() => dialog.openOnPress('time')}
              />
            }
          />
        </View>
      </View>
      {repeatText !== '' && <ThemedText variant="muted">{`Repeats: ${repeatText}`}</ThemedText>}
      {dialog.openPicker === 'date' && <DueDateDialog {...dialogProps} isOpen />}
      {dialog.openPicker === 'time' && <DueTimeDialog {...dialogProps} isOpen />}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { flexGrow: 1, flexBasis: 160 },
});
