import { type PropsWithChildren, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { TracksPerPageState } from '../music-library.domain';
import { TracksPerPageContext } from '../tracks-per-page.context';

export function TracksPerPageProvider({ children }: PropsWithChildren) {
  const { tracksPerPage: client } = useAppClients();
  const [tracksPerPage, setTracksPerPage] = useState(() => client.read());
  const state: TracksPerPageState = {
    tracksPerPage,
    chooseTracksPerPage(choice) {
      client.save(choice);
      setTracksPerPage(choice);
    },
  };

  return <TracksPerPageContext value={state}>{children}</TracksPerPageContext>;
}
