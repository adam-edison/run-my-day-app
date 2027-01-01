import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { createContext } from 'react';

import type { Notice } from '../layout/screen.domain';
import type { FollowedSounds, SpaceLimitState } from './announcement.domain';

export const FollowedSoundsContext = createContext<FollowedSounds | null>(null);

export const SpeechPreparationContext = createContext<SpeechPreparationActor | null>(null);

export const SoundNoticeContext = createContext<Notice | null>(null);

export const SpaceLimitContext = createContext<SpaceLimitState | null>(null);
