import Clock from 'lucide-react-native/icons/clock';
import { type ComponentRef, useRef } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FieldIconButton } from '../../form/components/FieldIconButton.component';
import { FormField } from '../../form/components/FormField.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import { spacing } from '../../theme/theme.domain';
import type { DueTimeFieldProps } from '../due.domain';
import { DueClearButton } from './DueClearButton.component';
import { DueClock } from './DueClock.component';

export function DueTimeField({
  draft,
  error,
  isClockOpen,
  clockMode,
  canEdit,
  onChange,
  onLeave,
  onOpenClock,
  onChooseHour,
  onChooseMinute,
  onChooseClockMode,
  onSetClock,
  onCloseClock,
  onSet,
}: DueTimeFieldProps) {
  const enterProps = useEnterKey(onSet);
  const timeRef = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <>
      <FormField
        ref={timeRef}
        label="Time"
        isLabelShown={false}
        placeholder="HH:MM"
        value={draft}
        errorMessage={error}
        isRequired={false}
        editable={canEdit}
        enterKeyHint="done"
        onChangeText={onChange}
        onBlur={onLeave}
        {...enterProps}
        trailing={
          <View style={styles.buttons}>
            {draft !== '' && (
              <DueClearButton
                label="Clear the time"
                canEdit={canEdit}
                fieldRef={timeRef}
                onClear={() => onChange('')}
              />
            )}
            <FieldIconButton
              label="Open the clock"
              icon={Clock}
              isDisabled={!canEdit}
              isSkippedByTab
              isBoxed
              onPress={onOpenClock}
            />
          </View>
        }
      />
      {isClockOpen && (
        <Dialog title="Choose the due time" isOpen onClose={onCloseClock}>
          <DueClock
            time={draft}
            mode={clockMode}
            canEdit={canEdit}
            onChooseHour={onChooseHour}
            onChooseMinute={onChooseMinute}
            onChooseMode={onChooseClockMode}
          />
          <Button title="Set time" variant="primary" disabled={!canEdit} onPress={onSetClock} />
        </Dialog>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', gap: spacing.xs },
});
