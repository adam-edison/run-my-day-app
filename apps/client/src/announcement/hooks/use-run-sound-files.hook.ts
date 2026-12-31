import { isSoundAhead, toFollowedRuns } from '@run-my-day/core/announcement';
import type { RunListActor } from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useEffect, useMemo, useRef } from 'react';

import { useAppClients } from '../../app.context';
import type { Notice } from '../../layout/screen.domain';
import { toMusicMessageText } from '../../music-player/music-player.messages';
import { useOwnSounds } from '../../own-sound/hooks/use-own-sounds.hook';
import { useTrackFiles } from '../../own-sound/hooks/use-track-files.hook';
import { listRunTracks, toFileMilliseconds } from '../../own-sound/start-sound-files.helpers';
import type { RunSoundFiles } from '../announcement.domain';

export function useRunSoundFiles(runList: RunListActor, notice: Notice): RunSoundFiles {
  const ownSounds = useOwnSounds();
  const snapshot = useSelector(runList, current => current);
  const followed = useMemo(() => toFollowedRuns(snapshot), [snapshot]);
  const tracks = listRunTracks(followed);
  const { lookedUpIds, files } = useTrackFiles(tracks);
  const folderIds = [...files.values()].map(({ folderId }) => folderId);
  const isRunGoing = isSoundAhead(followed);
  useFolderAccess([...new Set(folderIds)], isRunGoing, notice);
  useChangedFiles();
  return useMemo(
    () => ({ lookedUpIds, fileMilliseconds: toFileMilliseconds(ownSounds ?? [], files) }),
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
        const text = toMusicMessageText('noAccess');
        show(text);
      } else if (wasRefused.current) {
        close();
        announcementPlayer.reloadFiles();
      }
      wasRefused.current = answer === 'refused';
    });
  }, [folderText, isRunGoing, stepTracks, announcementPlayer, show, close]);
}

function useChangedFiles(): void {
  const { deviceData, announcementPlayer } = useAppClients();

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
