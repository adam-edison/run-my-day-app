import { type ComponentRef, useEffect, useRef, useState } from 'react';
import type { TextInput } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormField } from '../../form/components/FormField.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { Dialog } from '../../layout/components/Dialog.component';
import type { RepeatEndCountDialogProps } from '../repeat.domain';

export function RepeatEndCountDialog({
  draft,
  error,
  canEdit,
  onChange,
  onSet,
  onClose,
  onPressOutside,
}: RepeatEndCountDialogProps) {
  const enterProps = useEnterKey(onSet);
  const fieldRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    if (isShown) {
      fieldRef.current?.focus();
    }
  }, [isShown]);

  return (
    <Dialog
      title="Choose the repeat count"
      isOpen
      footer={<Button title="Set" variant="primary" disabled={!canEdit} onPress={onSet} />}
      onShow={() => setIsShown(true)}
      onClose={onClose}
      onPressOutside={onPressOutside}
    >
      <FormField
        label="Number of times"
        value={draft}
        errorMessage={error}
        isRequired={false}
        keyboardType="number-pad"
        enterKeyHint="done"
        ref={fieldRef}
        editable={canEdit}
        onChangeText={onChange}
        {...enterProps}
      />
    </Dialog>
  );
}
