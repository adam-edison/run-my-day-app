import { createContext } from 'react';

import type { TracksPerPageState } from './music-library.domain';

export const TracksPerPageContext = createContext<TracksPerPageState | null>(null);
