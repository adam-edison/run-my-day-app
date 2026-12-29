import { toSpeechPreparationState } from '@run-my-day/core/speech-preparation';
import { useSelector } from '@xstate/react';
import { useContext, useMemo } from 'react';

import { SpeechPreparationContext } from '../announcement.context';

export function useSpeechPreparation() {
  const actor = useContext(SpeechPreparationContext);

  if (actor === null) {
    throw new Error('SpeechPreparationContext provider is missing');
  }

  const snapshot = useSelector(actor, current => current);
  const state = useMemo(() => toSpeechPreparationState(snapshot), [snapshot]);
  return { state, downloadAgain: () => actor.send({ type: 'retried' }) };
}
