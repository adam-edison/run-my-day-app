import { isSoundAhead, openingDay, toFollowedRuns } from '@run-my-day/core/announcement';
import type { CatalogTrack } from '@run-my-day/core/music-library';
import type { RunListActor } from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useEffect, useMemo, useRef } from 'react';

import { useAppClients } from '../../app.context';
import type { Notice } from '../../layout/screen.domain';
import { useOwnSounds } from '../../own-sound/hooks/use-own-sounds.hook';
import { useTrackFiles } from '../../own-sound/hooks/use-track-files.hook';
import { NO_FOLDER_ACCESS } from '../../own-sound/own-sound.messages';
import { listRunTracks, toFileMilliseconds } from '../../own-sound/start-sound-files.helpers';
import type { RunSoundFiles } from '../announcement.domain';

export function useRunSoundFiles(runList: RunListActor, notice: Notice): RunSoundFiles {
  const ownSounds = useOwnSounds();
  const snapshot = useSelector(runList, current => current);
  const followed = useMemo(() => toFollowedRuns(snapshot, openingDay), [snapshot]);
  const tracks = listRunTracks(followed);
  const { lookedUpIds, files } = useTrackFiles(tracks);
  const folderIds = [...files.values()].map(({ folderId }) => folderId);
  const isRunGoing = isSoundAhead(followed);
  useFolderAccess([...new Set(folderIds)], isRunGoing, notice);
  useChangedFiles(files);
  return useMemo(
    () => ({
      areOwnSoundsRead: ownSounds !== null,
      lookedUpIds,
      fileMilliseconds: toFileMilliseconds(ownSounds ?? [], files),
    }),
    [lookedUpIds, files, ownSounds]
  );
}

function useFolderAccess(folderIds: string[], isRunGoing: boolean, { show, close }: Notice): void {
  const { stepTracks, announcementPlayer } = useAppClients();
  const wasRefused = useRef(false);
  const folderText = JSON.stringify(folderIds);

  useEffect(() => {
    const folders: string[] = JSON.parse(folderText);

    if (!isRunGoing || folders.length === 0) {
      return;
    }

    const answers = stepTracks.requestAccess(folders).catch(() => 'refused' as const);
    void answers.then(answer => {
      if (answer === 'refused') {
        show(NO_FOLDER_ACCESS);
      } else if (wasRefused.current) {
        close();
        announcementPlayer.reloadFiles();
      }
      wasRefused.current = answer === 'refused';
    });
  }, [folderText, isRunGoing, stepTracks, announcementPlayer, show, close]);
}

function useChangedFiles(files: ReadonlyMap<string, CatalogTrack>): void {
  const { deviceData, announcementPlayer } = useAppClients();
  const places = [...files].map(([id, { folderId, path }]) => [id, folderId, path]);
  const placeText = JSON.stringify(places);

  useEffect(() => announcementPlayer.reloadFiles(), [placeText, announcementPlayer]);

  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (event === 'ownSoundChanged') {
          announcementPlayer.reloadFiles();
        }
      }),
    [deviceData, announcementPlayer]
  );
}
