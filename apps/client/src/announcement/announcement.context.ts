import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { createContext } from 'react';

import type { Notice } from '../layout/screen.domain';
import type { SpaceLimitState } from './announcement.domain';

export const SpeechPreparationContext = createContext<SpeechPreparationActor | null>(null);

export const SoundNoticeContext = createContext<Notice | null>(null);

export const SpaceLimitContext = createContext<SpaceLimitState | null>(null);
