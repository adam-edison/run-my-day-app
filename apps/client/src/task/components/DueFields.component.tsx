import { toDraftRepeatText } from '@run-my-day/core/task';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Clock from 'lucide-react-native/icons/clock';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import { useScreenSheet } from '../../layout/hooks/use-screen-sheet.hook';
import type { ViewElement } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { DuePickerKind, DuePickerToggle } from '../repeat.domain';
import type { DueFieldsProps } from '../task.domain';
import { DueSheet } from './DueSheet.component';

export function DueFields(props: DueFieldsProps) {
  const { due, dueDateError, dueTimeError, repeat, canEdit, onChangeDue } = props;
  const fieldsRef = useRef<ViewElement>(null);
  const [openPicker, setOpenPicker] = useState<DuePickerKind | null>(null);
  const repeatText = repeat.preset === 'none' ? '' : toDraftRepeatText(repeat, due.date);
  useScreenSheet(
    openPicker === null ? null : (
      <DueSheet
        {...props}
        openPicker={openPicker}
        anchorRef={fieldsRef}
        onClose={() => setOpenPicker(null)}
      />
    )
  );

  return (
    <View style={styles.section}>
      <View ref={fieldsRef} style={styles.fields}>
        <View style={styles.field}>
          <FormField
            label="Due date"
            placeholder="YYYY-MM-DD"
            value={due.date}
            errorMessage={dueDateError}
            isRequired={false}
            isHighlighted={openPicker === 'date'}
            editable={canEdit}
            onFocus={() => setOpenPicker('date')}
            onChangeText={date => onChangeDue({ ...due, date })}
            trailing={
              <IconButton
                label="Open the date picker"
                icon={CalendarDays}
                isSkippedByTab
                onPress={() => togglePicker({ kind: 'date', openPicker, setOpenPicker })}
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
            isHighlighted={openPicker === 'time'}
            editable={canEdit}
            onFocus={() => setOpenPicker('time')}
            onChangeText={time => onChangeDue({ ...due, time })}
            trailing={
              <IconButton
                label="Open the time picker"
                icon={Clock}
                isSkippedByTab
                onPress={() => togglePicker({ kind: 'time', openPicker, setOpenPicker })}
              />
            }
          />
        </View>
      </View>
      {repeatText !== '' && <ThemedText variant="muted">{`Repeats: ${repeatText}`}</ThemedText>}
    </View>
  );
}

function togglePicker({ kind, openPicker, setOpenPicker }: DuePickerToggle): void {
  setOpenPicker(openPicker === kind ? null : kind);
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { flexGrow: 1, flexBasis: 160 },
});
