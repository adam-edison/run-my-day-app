import type { AfterAdd } from '@run-my-day/core/name-capture';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useKeepOnExpiry } from '../../authentication/hooks/use-kept-input.hook';
import type { NameCaptureInput } from '../name-capture.domain';
import { useAddFieldText } from './use-add-field-text.hook';

export function useNameCapture({
  added,
  keptName,
  keptNameKey,
  unconfirmedMessage,
  createMachine,
  toSaveError,
  onCaptured,
  onUnconfirmed,
}: NameCaptureInput) {
  const { ids } = useAppClients();
  const { text: name, setText, submitText, clearSubmittedText } = useAddFieldText(keptName ?? '');
  useKeepOnExpiry(keptNameKey, name === '' ? null : name);
  const [machine] = useState(() =>
    createMachine({
      finishCapture: item => {
        clearSubmittedText();
        added.show(item.name);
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
      setText(value);
      send({ type: 'nameChanged' });
    },
    submit(afterAdd: AfterAdd): void {
      added.hide();
      send({ type: 'submitted', name: submitText(), operationId: ids.createId(), afterAdd });
    },
  };
}
