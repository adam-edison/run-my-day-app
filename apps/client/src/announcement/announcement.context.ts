import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { createContext } from 'react';

import type { SpaceLimitState } from './announcement.domain';

export const SpeechPreparationContext = createContext<SpeechPreparationActor | null>(null);

export const SpaceLimitContext = createContext<SpaceLimitState | null>(null);
