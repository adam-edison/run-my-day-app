import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormField } from '../../form/components/FormField.component';
import { FieldClearButton } from '../../form/components/FieldClearButton.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { DueDialogProps } from '../due.domain';
import { DueDatePicker } from './DueDatePicker.component';
import { DueOptionalSwitch } from './DueOptionalSwitch.component';
import { DueRepeatSettings } from './DueRepeatSettings.component';
import { DueTimeField } from './DueTimeField.component';
import { RepeatCustomHeader } from './RepeatCustomHeader.component';
import { RepeatCustomPage } from './RepeatCustomPage.component';

export function DueDialog({
  draft,
  error,
  canEdit,
  optional,
  ifMissed,
  calendar,
  time,
  repeat,
  repeatEnds,
  custom,
  onChangeDraft,
  onClearDraft,
  onSet,
  setPresses,
  focusedPart = 'date',
  onDismiss,
}: DueDialogProps) {
  const enterProps = useEnterKey(onSet);
  const dateRef = useRef<ComponentRef<typeof TextInput>>(null);
  const isPhone = useScreenSizeName() === 'phone';
  const repeatRef = useRef<ComponentRef<typeof View>>(null);
  const endsRef = useRef<ComponentRef<typeof View>>(null);
  const isCustomOpen = custom !== null;
  const wasCustomOpen = useRef(isCustomOpen);
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    if (wasCustomOpen.current && !isCustomOpen) {
      repeatRef.current?.focus();
    }

    wasCustomOpen.current = isCustomOpen;
  }, [isCustomOpen]);

  useEffect(() => {
    if (focusedPart === 'repeat') {
      repeatRef.current?.focus();
    } else if (focusedPart === 'ends') {
      endsRef.current?.focus();
    } else if (!isPhone) {
      dateRef.current?.focus();
    }
  }, [isPhone, focusedPart, isShown]);

  return (
    <Dialog
      title="Choose the due date"
      isOpen
      onShow={() => setIsShown(true)}
      isFullScreenOnPhone
      scrollRequest={{
        edge: toErrorEdge(error ?? time.error, repeatEnds?.error),
        count: setPresses,
      }}
      header={
        custom === null ? (
          <ThemedText variant="label">Due</ThemedText>
        ) : (
          <RepeatCustomHeader onBack={custom.onBack} />
        )
      }
      footer={
        custom === null ? (
          <Button title="Set date" variant="primary" disabled={!canEdit} onPress={onSet} />
        ) : null
      }
      onClose={onDismiss}
    >
      {custom !== null && <RepeatCustomPage {...custom} canEdit={canEdit} />}
      <View style={[styles.body, custom !== null && styles.hidden]}>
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
              editable={canEdit}
              enterKeyHint="done"
              onChangeText={onChangeDraft}
              {...enterProps}
              trailing={
                draft === '' ? undefined : (
                  <FieldClearButton
                    label="Clear the date"
                    disabled={!canEdit}
                    onPress={() => {
                      onClearDraft();
                      if (!isPhone) {
                        dateRef.current?.focus();
                      }
                    }}
                  />
                )
              }
            />
          </View>
          <View style={styles.cell}>
            <DueTimeField {...time} canEdit={canEdit} onSet={onSet} />
          </View>
        </View>
        <DueOptionalSwitch {...optional} canEdit={canEdit} />
        <DueDatePicker {...calendar} draft={draft} canEdit={canEdit} onPressDate={onChangeDraft} />
        <DueRepeatSettings
          repeat={repeat}
          ifMissed={ifMissed}
          repeatEnds={repeatEnds}
          buttonRef={repeatRef}
          endsRef={endsRef}
          canEdit={canEdit}
        />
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
  body: { gap: spacing.xs },
  hidden: { display: 'none' },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1, minWidth: 0 },
});
