import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useKeepOnExpiry } from '../../authentication/hooks/use-kept-input.hook';
import type { NameCaptureInput } from '../name-capture.domain';

export function useNameCapture({
  keptName,
  keptNameKey,
  unconfirmedMessage,
  createMachine,
  toSaveError,
  onCaptured,
  onUnconfirmed,
}: NameCaptureInput) {
  const { ids } = useAppClients();
  const [name, setName] = useState(keptName ?? '');
  useKeepOnExpiry(keptNameKey, name === '' ? null : name);
  const [machine] = useState(() =>
    createMachine({
      finishCapture: item => {
        setName('');
        onCaptured(item);
      },
      refreshItems: onUnconfirmed,
    })
  );
  const [snapshot, send] = useMachine(machine);
  const { nameError, saveRejection, isSaveUnconfirmed } = snapshot.context;

  return {
    name,
    nameError,
    saveError: isSaveUnconfirmed ? unconfirmedMessage : toSaveError(saveRejection),
    isSaving: snapshot.matches('saving'),
    changeName(value: string): void {
      setName(value);
      send({ type: 'nameChanged' });
    },
    submit(isEditorWanted: boolean): void {
      send({ type: 'submitted', name, operationId: ids.createId(), isEditorWanted });
    },
  };
}
