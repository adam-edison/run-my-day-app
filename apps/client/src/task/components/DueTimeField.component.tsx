import Clock from 'lucide-react-native/icons/clock';

import { Button } from '../../form/components/Button.component';
import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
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
  isTyping,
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
        editable={canEdit && isTyping}
        enterKeyHint="done"
        onChangeText={onChange}
        {...enterProps}
        trailing={
          <IconButton
            label="Open the clock"
            icon={Clock}
            disabled={!canEdit}
            isSkippedByTab
            onPress={onOpenClock}
          />
        }
      />
      {isClockOpen && (
        <Dialog title="Choose the due time" isOpen isDismissible onClose={onCloseClock}>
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
