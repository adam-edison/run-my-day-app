import type { NoteSource } from '@run-my-day/core/task-notes';
import { createContext } from 'react';

export const NotesSourceContext = createContext<WeakMap<object, NoteSource> | null>(null);
