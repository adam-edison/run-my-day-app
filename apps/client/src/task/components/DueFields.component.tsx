import { type DueField, toClearedDue } from '@run-my-day/core/due-dialog';
import { toRepeatText } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import { useDueDialog } from '../hooks/use-due-dialog.hook';
import type { DueFieldsProps } from '../due.domain';
import { DueDialog } from './DueDialog.component';
import { DueFieldInput } from './DueFieldInput.component';
import { RepeatLabel } from './RepeatLabel.component';

const dueFields: DueField[] = ['date', 'time'];

export function DueFields({
  due,
  repeat,
  dueDateError,
  dueTimeError,
  canEdit,
  calendarSettings,
  onChangeDue,
}: DueFieldsProps) {
  const dialog = useDueDialog({ due, repeat, calendarSettings, onChangeDue });
  const errors = { date: dueDateError, time: dueTimeError };

  return (
    <View style={styles.fields}>
      {dueFields.map(field => (
        <View key={field} style={styles.field}>
          <DueFieldInput
            field={field}
            fieldRef={dialog.fieldRefs[field]}
            value={due[field]}
            errorMessage={errors[field]}
            canEdit={canEdit}
            onChangeText={value => onChangeDue({ ...due, [field]: value }, 'typed')}
            onFocus={() => canEdit && dialog.focusField(field)}
            onOpen={() => canEdit && dialog.open(field)}
            onClear={() => {
              const clearedDue = toClearedDue(due, field);
              onChangeDue(clearedDue, 'tapped');
            }}
          />
        </View>
      ))}
      {repeat !== null && (
        <View style={styles.repeat}>
          <RepeatLabel repeatText={toRepeatText(repeat)} />
        </View>
      )}
      {dialog.openField !== null && (
        <DueDialog
          field={dialog.openField}
          draft={dialog.draft}
          error={dialog.error}
          clockMode={dialog.clockMode}
          canEdit={canEdit}
          calendar={dialog.calendar}
          repeat={dialog.repeat}
          repeatEnds={dialog.repeatEnds}
          onChangeDraft={dialog.changeDraft}
          onChooseHour={dialog.chooseHour}
          onChooseMinute={dialog.chooseMinute}
          onChooseClockMode={dialog.chooseClockMode}
          onSet={dialog.set}
          onDismiss={dialog.dismiss}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { flexGrow: 1, flexBasis: 160 },
  repeat: { flexBasis: '100%', flexDirection: 'row' },
});
