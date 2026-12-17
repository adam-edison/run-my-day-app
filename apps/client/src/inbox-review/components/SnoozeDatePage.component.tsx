import type { DueDraft } from '@run-my-day/core/task';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormField } from '../../form/components/FormField.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import { DueDatePicker } from '../../task/components/DueDatePicker.component';
import { DueTimeField } from '../../task/components/DueTimeField.component';
import { useDueDialog } from '../../task/hooks/use-due-dialog.hook';
import { spacing } from '../../theme/theme.domain';
import type { SnoozeDatePageProps } from '../inbox-review.domain';

const noDue: DueDraft = { date: '', time: '' };

export function SnoozeDatePage({ calendarSettings, onPickDate, onClose }: SnoozeDatePageProps) {
  const { isOpen, dialogProps, open } = useDueDialog({
    due: noDue,
    repeat: null,
    calendarSettings,
    onChangeDue: ({ date, time }) => {
      if (date.trim() === '') {
        onClose();
        return;
      }

      onPickDate(date, time.trim() === '' ? null : time);
    },
  });
  const wasOpen = useRef(false);
  const openOnMount = useRef(open);
  const { draft, error, calendar, time, onChangeDraft, onSet, onDismiss } = dialogProps;
  const enterProps = useEnterKey(onSet);

  useEffect(() => {
    openOnMount.current();
  }, []);

  useEffect(() => {
    if (wasOpen.current && !isOpen) {
      onClose();
    }

    wasOpen.current = isOpen;
  }, [isOpen, onClose]);

  return (
    <Dialog
      title="Snooze until"
      isOpen={isOpen}
      isDismissible
      isFullScreenOnPhone
      footer={<Button title="Snooze" variant="primary" onPress={onSet} />}
      onClose={onDismiss}
    >
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={styles.cell}>
            <FormField
              label="Date"
              isLabelShown={false}
              placeholder="YYYY-MM-DD"
              value={draft}
              errorMessage={error}
              isRequired={false}
              enterKeyHint="done"
              onChangeText={onChangeDraft}
              {...enterProps}
            />
          </View>
          <View style={styles.cell}>
            <DueTimeField {...time} canEdit onSet={onSet} />
          </View>
        </View>
        <DueDatePicker {...calendar} draft={draft} canEdit onPressDate={onChangeDraft} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1, minWidth: 0 },
});
