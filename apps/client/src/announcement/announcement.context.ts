import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { createContext } from 'react';

export const SpeechPreparationContext = createContext<SpeechPreparationActor | null>(null);
