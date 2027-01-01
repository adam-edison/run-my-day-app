import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useLoadedSummary } from '../../music-library/hooks/use-loaded-summary.hook';
import type { FoundTrackFiles, StepTrack } from '../step-track.domain';

const noFiles: FoundTrackFiles = { lookedUpIds: new Set(), files: new Map() };

export function useTrackFiles(tracks: StepTrack[]): FoundTrackFiles {
  const { stepTracks } = useAppClients();
  const summary = useLoadedSummary();
  const [found, setFound] = useState(noFiles);
  const trackText = JSON.stringify(tracks);

  useEffect(() => {
    const lookedUp: StepTrack[] = JSON.parse(trackText);
    const ids = lookedUp.map(({ id }) => id);
    const lookedUpIds = new Set(ids);
    let isNewest = true;
    const search = stepTracks.findFiles(lookedUp).catch(() => noFiles.files);
    void search.then(files => {
      if (isNewest) {
        setFound({ lookedUpIds, files });
      }
    });

    return () => {
      isNewest = false;
    };
  }, [trackText, stepTracks, summary]);

  return found;
}
