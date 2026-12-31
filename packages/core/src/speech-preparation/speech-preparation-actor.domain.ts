import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { createSpeechPreparationMachine } from './speech-preparation.machine';

type SpeechPreparationMachine = ReturnType<typeof createSpeechPreparationMachine>;

export type SpeechPreparationActor = ActorRefFrom<SpeechPreparationMachine>;

export type SpeechPreparationSnapshot = SnapshotFrom<SpeechPreparationMachine>;
