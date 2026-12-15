import Pencil from 'lucide-react-native/icons/pencil';
import { type ComponentRef, useEffect, useRef } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { DueDialogProps } from '../due.domain';
import { DueDatePicker } from './DueDatePicker.component';
import { DueTimeField } from './DueTimeField.component';
import { RepeatEndsField } from './RepeatEndsField.component';
import { RepeatField } from './RepeatField.component';

export function DueDialog({
  draft,
  error,
  canEdit,
  isTyping,
  calendar,
  time,
  repeat,
  repeatEnds,
  onChangeDraft,
  onStartTyping,
  onSet,
  setPresses,
  onDismiss,
}: DueDialogProps) {
  const enterProps = useEnterKey(onSet);
  const dateRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (isTyping) {
      dateRef.current?.focus();
    }
  }, [isTyping]);

  return (
    <Dialog
      title="Choose the due date"
      isOpen
      isDismissible
      isFullScreenOnPhone
      scrollRequest={{
        edge: toErrorEdge(error ?? time.error, repeatEnds?.error),
        count: setPresses,
      }}
      header={
        <View style={styles.header}>
          <ThemedText variant="label">Due</ThemedText>
          {!isTyping && (
            <IconButton
              label="Type the date and time"
              icon={Pencil}
              disabled={!canEdit}
              onPress={onStartTyping}
            />
          )}
        </View>
      }
      footer={<Button title="Set date" variant="primary" disabled={!canEdit} onPress={onSet} />}
      onClose={onDismiss}
    >
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={styles.cell}>
            <FormField
              ref={dateRef}
              label="Date"
              isLabelShown={false}
              placeholder="YYYY-MM-DD"
              value={draft}
              errorMessage={error}
              isRequired={false}
              editable={canEdit && isTyping}
              enterKeyHint="done"
              onChangeText={onChangeDraft}
              {...enterProps}
            />
          </View>
          <View style={styles.cell}>
            <DueTimeField {...time} canEdit={canEdit} isTyping={isTyping} onSet={onSet} />
          </View>
        </View>
        <DueDatePicker {...calendar} draft={draft} canEdit={canEdit} onPressDate={onChangeDraft} />
        {repeatEnds === null ? (
          <RepeatField {...repeat} canEdit={canEdit} />
        ) : (
          <RepeatEndsField {...repeatEnds} repeat={repeat} canEdit={canEdit} />
        )}
      </View>
    </Dialog>
  );
}

function toErrorEdge(topError: string | null, endsError: string | null | undefined) {
  if (endsError !== null && endsError !== undefined) {
    return 'end';
  }

  return topError === null ? null : 'start';
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  body: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1, minWidth: 0 },
});
