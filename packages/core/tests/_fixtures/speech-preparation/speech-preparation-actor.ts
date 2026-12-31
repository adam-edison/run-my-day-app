import { onTestFinished } from 'vitest';
import { createActor } from 'xstate';

import {
  createSpeechPreparationMachine,
  type SpeechPorts,
  type SpeechPreparationState,
  toSpeechPreparationState,
} from '../../../src/speech-preparation/speech-preparation';

export function startPreparation(ports: SpeechPorts, texts: string[]) {
  const actor = createActor(createSpeechPreparationMachine(ports));
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  actor.send({ type: 'opened' });
  actor.send({ type: 'textsChanged', texts });
  return {
    actor,
    readState(): SpeechPreparationState {
      const snapshot = actor.getSnapshot();
      return toSpeechPreparationState(snapshot);
    },
  };
}
