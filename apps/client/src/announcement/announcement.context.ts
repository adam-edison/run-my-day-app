import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { createContext } from 'react';

import type { FollowedSounds } from './announcement.domain';

export const FollowedSoundsContext = createContext<FollowedSounds | null>(null);

export const SpeechPreparationContext = createContext<SpeechPreparationActor | null>(null);
