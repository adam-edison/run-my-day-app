import type { SaveStatus } from '@run-my-day/core/task-editor';
import { createContext } from 'react';

export const SaveStatusContext = createContext<SaveStatus | null>(null);
