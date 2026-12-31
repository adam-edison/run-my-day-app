import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { createContext } from 'react';

import type { Notice } from '../layout/screen.domain';

export const SpeechPreparationContext = createContext<SpeechPreparationActor | null>(null);

export const SoundNoticeContext = createContext<Notice | null>(null);
