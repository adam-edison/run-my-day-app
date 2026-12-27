import { createContext } from 'react';

import type { TextHeaders } from './notes.domain';

export const NoteHeadersContext = createContext<TextHeaders | null>(null);
