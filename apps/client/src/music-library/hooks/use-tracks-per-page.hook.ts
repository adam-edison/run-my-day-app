import { useContext } from 'react';

import type { TracksPerPageState } from '../music-library.domain';
import { TracksPerPageContext } from '../tracks-per-page.context';

export function useTracksPerPage(): TracksPerPageState {
  const state = useContext(TracksPerPageContext);

  if (state === null) {
    throw new Error('TracksPerPageContext provider is missing');
  }

  return state;
}
