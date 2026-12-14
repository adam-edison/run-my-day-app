import type { DueField } from '@run-my-day/core/due-dialog';
import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import { useDueDialog } from '../hooks/use-due-dialog.hook';
import type { DueFieldsProps } from '../due.domain';
import { DueDialog } from './DueDialog.component';
import { DueFieldInput } from './DueFieldInput.component';

const dueFields: DueField[] = ['date', 'time'];

export function DueFields({
  due,
  dueDateError,
  dueTimeError,
  canEdit,
  onChangeDue,
}: DueFieldsProps) {
  const dialog = useDueDialog({ due, onChangeDue });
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
            onChangeText={value => onChangeDue({ ...due, [field]: value })}
            onFocus={() => dialog.focusField(field)}
            onOpen={() => dialog.open(field)}
            onClear={() => onChangeDue({ ...due, [field]: '' })}
          />
        </View>
      ))}
      {dialog.openField !== null && (
        <DueDialog
          field={dialog.openField}
          draft={dialog.draft}
          error={dialog.error}
          canEdit={canEdit}
          onChangeDraft={dialog.changeDraft}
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
});
