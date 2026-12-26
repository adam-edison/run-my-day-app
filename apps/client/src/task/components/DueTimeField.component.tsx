import Timer from 'lucide-react-native/icons/timer';

import { Button } from '../../form/components/Button.component';
import { FieldIconButton } from '../../form/components/FieldIconButton.component';
import { FormField } from '../../form/components/FormField.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import type { DueTimeFieldProps } from '../due.domain';
import { DueClock } from './DueClock.component';

export function DueTimeField({
  draft,
  error,
  isClockOpen,
  clockMode,
  canEdit,
  onChange,
  onOpenClock,
  onChooseHour,
  onChooseMinute,
  onChooseClockMode,
  onSetClock,
  onCloseClock,
  onSet,
}: DueTimeFieldProps) {
  const enterProps = useEnterKey(onSet);

  return (
    <>
      <FormField
        label="Time"
        isLabelShown={false}
        placeholder="HH:MM"
        value={draft}
        errorMessage={error}
        isRequired={false}
        editable={canEdit}
        enterKeyHint="done"
        onChangeText={onChange}
        {...enterProps}
        trailing={
          <FieldIconButton
            label="Open the clock"
            icon={Timer}
            isDisabled={!canEdit}
            isSkippedByTab
            onPress={onOpenClock}
          />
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
