import {
  followRuns,
  isSoundAhead,
  listNextSounds,
  listNextTexts,
  listPlannedSounds,
  type RunQueues,
  toFollowedRuns,
} from '@run-my-day/core/announcement';
import type { RunListActor } from '@run-my-day/core/routine-run';
import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { useEffect, useRef } from 'react';

import { useAppClients } from '../../app.context';
import type { AppClients } from '../../app.domain';
import type { Notice } from '../../layout/screen.domain';
import { listRunTracks } from '../../own-sound/start-sound-files.helpers';
import { useRunListActor } from '../../routine-run/hooks/use-routine-run.hook';
import type { RunSoundFiles } from '../announcement.domain';
import { toChosenSound } from '../default-sound.helpers';
import { useAnnouncementVolumes } from './use-announcement-volumes.hook';
import { useDefaultSound } from './use-default-sound.hook';
import { useRunSoundFiles } from './use-run-sound-files.hook';

export function useRunAnnouncements(speech: SpeechPreparationActor, notice: Notice): void {
  const { announcementPlayer, clock } = useAppClients();
  const runList = useRunListActor();
  const defaultSound = useDefaultSound();
  const volumes = useAnnouncementVolumes();
  const files = useRunSoundFiles(runList, notice);
  const filesRef = useRef(files);
  const followRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const follow = createRunFollower(
      { announcementPlayer, clock },
      { runList, speech, readFiles: () => filesRef.current }
    );
    const runs = runList.subscribe(follow);
    const speeches = speech.subscribe(follow);
    followRef.current = follow;

    return () => {
      runs.unsubscribe();
      speeches.unsubscribe();
      followRef.current = null;
      announcementPlayer.follow({ sounds: [], nextTexts: [], isRunGoing: false });
    };
  }, [runList, speech, announcementPlayer, clock]);

  useEffect(() => {
    if (defaultSound !== null) {
      const sound = toChosenSound(defaultSound);
      announcementPlayer.changeDefaultSound(sound);
      followRef.current?.();
    }
  }, [defaultSound, announcementPlayer]);

  useEffect(() => {
    if (volumes !== null) {
      announcementPlayer.changeVolumes(volumes);
    }
  }, [volumes, announcementPlayer]);

  useEffect(() => {
    filesRef.current = files;
    followRef.current?.();
  }, [files]);
}

function createRunFollower(
  { announcementPlayer, clock }: Pick<AppClients, 'announcementPlayer' | 'clock'>,
  {
    runList,
    speech,
    readFiles,
  }: {
    runList: RunListActor;
    speech: SpeechPreparationActor;
    readFiles: () => RunSoundFiles;
  }
): () => void {
  const openedAt = clock.now().getTime();
  let queues: RunQueues = new Map();

  return () => {
    const now = clock.now().getTime();
    const snapshot = runList.getSnapshot();
    const followed = toFollowedRuns(snapshot);
    const { lookedUpIds, fileMilliseconds } = readFiles();
    const isLookingUp = listRunTracks(followed).some(({ id }) => !lookedUpIds.has(id));

    if (isLookingUp) {
      return;
    }

    const { lengths: speechMilliseconds } = speech.getSnapshot().context;
    const { defaultSoundMilliseconds, canVibrate } = announcementPlayer;
    const lengths = { speechMilliseconds, defaultSoundMilliseconds, fileMilliseconds };
    const sounds = { ...lengths, canVibrate };
    queues = followRuns(queues, followed, { openedAt, now, sounds });
    announcementPlayer.follow({
      sounds: listPlannedSounds(queues),
      nextTexts: listNextTexts(followed, sounds),
      nextSounds: listNextSounds(followed),
      isRunGoing: isSoundAhead(followed),
    });
  };
}
