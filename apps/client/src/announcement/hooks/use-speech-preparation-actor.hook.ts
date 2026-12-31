import {
  createSpeechPreparationMachine,
  type SpeechPreparationActor,
} from '@run-my-day/core/speech-preparation';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useSpeechTexts } from './use-speech-texts.hook';

export function useSpeechPreparationActor(
  isShown: boolean,
  spaceLimit: number
): SpeechPreparationActor {
  const { voice, speechLibrary } = useAppClients();
  const [machine] = useState(() =>
    createSpeechPreparationMachine({ voice, speechStore: speechLibrary })
  );
  const actor = useActorRef(machine, { input: { spaceLimit } });
  const texts = useSpeechTexts(isShown);

  useEffect(() => {
    actor.send({ type: 'spaceLimitChanged', spaceLimit });
  }, [spaceLimit, actor]);

  useEffect(() => {
    if (!isShown) {
      return;
    }

    actor.send({ type: 'opened' });
    return () => actor.send({ type: 'closed' });
  }, [isShown, actor]);

  useEffect(() => {
    if (texts !== null) {
      actor.send({ type: 'textsChanged', texts });
    }
  }, [texts, actor]);

  return actor;
}
