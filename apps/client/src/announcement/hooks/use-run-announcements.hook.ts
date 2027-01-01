import {
  type AnnouncedDay,
  openingDay,
  followDay,
  followRuns,
  isSoundAhead,
  listNextSounds,
  listNextTexts,
  listPlannedSounds,
  type RunQueues,
  toFollowedRuns,
} from '@run-my-day/core/announcement';
import { MUSIC_LEAD_MILLISECONDS } from '@run-my-day/core/run-music';
import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { useEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { Notice } from '../../layout/screen.domain';
import { isLookingUpFiles } from '../../own-sound/start-sound-files.helpers';
import { useRunListActor } from '../../routine-run/hooks/use-routine-run.hook';
import { toChosenSound } from '../default-sound.helpers';
import type { FollowedSounds, RunFollowerInput } from '../announcement.domain';
import { useAnnouncementSettings } from './use-announcement-settings.hook';
import { useAnnouncementVolumes } from './use-announcement-volumes.hook';
import { useDefaultSound } from './use-default-sound.hook';
import { useRunSoundFiles } from './use-run-sound-files.hook';

export function useRunAnnouncements(
  speech: SpeechPreparationActor,
  notice: Notice
): FollowedSounds | null {
  const { announcementPlayer, clock, musicSound } = useAppClients();
  const runList = useRunListActor();
  const [followed, setFollowed] = useState<FollowedSounds | null>(null);
  const defaultSound = useDefaultSound();
  const settings = useAnnouncementSettings();
  const announcesFreeTimeRef = useRef(true);
  const volumes = useAnnouncementVolumes();
  const files = useRunSoundFiles(runList, notice);
  const filesRef = useRef(files);
  const followRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const sources = { runList, speech, readFiles: () => filesRef.current };
    const input = {
      announcementPlayer,
      clock,
      musicSound,
      ...sources,
      readAnnouncesFreeTime: () => announcesFreeTimeRef.current,
    };
    const follow = createRunFollower(input, setFollowed);
    const runs = runList.subscribe(follow);
    const speeches = speech.subscribe(follow);
    followRef.current = follow;

    return () => {
      runs.unsubscribe();
      speeches.unsubscribe();
      followRef.current = null;
      announcementPlayer.follow({ sounds: [], nextTexts: [], isRunGoing: false });
    };
  }, [runList, speech, announcementPlayer, clock, musicSound]);

  useEffect(() => {
    if (defaultSound !== null) {
      const sound = toChosenSound(defaultSound);
      announcementPlayer.changeDefaultSound(sound);
      followRef.current?.();
    }
  }, [defaultSound, announcementPlayer]);

  useEffect(() => {
    announcesFreeTimeRef.current = settings?.announcesFreeTime ?? true;
  }, [settings]);

  useEffect(() => {
    if (volumes !== null) {
      announcementPlayer.changeVolumes(volumes);
    }
  }, [volumes, announcementPlayer]);

  useEffect(() => {
    filesRef.current = files;
    followRef.current?.();
  }, [files]);

  return followed;
}

function createRunFollower(
  {
    announcementPlayer,
    clock,
    musicSound,
    runList,
    speech,
    readFiles,
    readAnnouncesFreeTime,
  }: RunFollowerInput,
  onFollowed: (followed: FollowedSounds) => void
): () => void {
  const openedAt = clock.now().getTime();
  let day: AnnouncedDay = openingDay;
  let queues: RunQueues = new Map();

  return () => {
    const now = clock.now().getTime();
    const snapshot = runList.getSnapshot();
    const announcesFreeTime = readAnnouncesFreeTime();
    day = followDay(day, snapshot, { now, announcesFreeTime });
    const followed = toFollowedRuns(snapshot, day);
    const { fileMilliseconds, ...lookedUp } = readFiles();

    if (isLookingUpFiles(followed, lookedUp)) {
      return;
    }

    const { lengths: speechMilliseconds } = speech.getSnapshot().context;
    const { defaultSoundMilliseconds, canVibrate } = announcementPlayer;
    const lengths = { speechMilliseconds, defaultSoundMilliseconds, fileMilliseconds };
    const sounds = { ...lengths, canVibrate };
    const leadMilliseconds = musicSound.isSounding ? MUSIC_LEAD_MILLISECONDS : 0;
    queues = followRuns(queues, followed, { openedAt, now, sounds, leadMilliseconds });
    announcementPlayer.follow({
      sounds: listPlannedSounds(queues),
      nextTexts: listNextTexts(followed, sounds),
      nextSounds: listNextSounds(followed),
      isRunGoing: isSoundAhead(followed),
    });
    onFollowed({ snapshot, queues });
  };
}
