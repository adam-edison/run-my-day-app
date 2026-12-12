import { StyleSheet, View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { useSaveShortcut } from '../../form/hooks/use-save-shortcut.hook';
import { spacing } from '../../theme/theme.domain';
import type { DueFieldsProps } from '../task.domain';

export function DueFields({
  due,
  dueDateError,
  dueTimeError,
  canEdit,
  onChangeDue,
  onSave,
}: DueFieldsProps) {
  const saveOnShortcut = useSaveShortcut(onSave);

  return (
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
          onKeyPress={saveOnShortcut}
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
          onKeyPress={saveOnShortcut}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { flexGrow: 1, flexBasis: 160 },
});
