import {
  type AnnouncedDay,
  openingDay,
  followDay,
  followRuns,
  isSoundAhead,
  listNextTexts,
  listPlannedSounds,
  type RunQueues,
  toFollowedRuns,
} from '@run-my-day/core/announcement';
import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { useEffect, useRef } from 'react';

import { useAppClients } from '../../app.context';
import { useRunListActor } from '../../routine-run/hooks/use-routine-run.hook';
import { toChosenSound } from '../default-sound.helpers';
import type { RunFollowerInput } from '../announcement.domain';
import { useAnnouncementSettings } from './use-announcement-settings.hook';
import { useAnnouncementVolumes } from './use-announcement-volumes.hook';
import { useDefaultSound } from './use-default-sound.hook';

export function useRunAnnouncements(speech: SpeechPreparationActor): void {
  const { announcementPlayer, clock } = useAppClients();
  const runList = useRunListActor();
  const defaultSound = useDefaultSound();
  const settings = useAnnouncementSettings();
  const announcesFreeTimeRef = useRef(true);
  const volumes = useAnnouncementVolumes();
  const followRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const follow = createRunFollower({
      announcementPlayer,
      clock,
      runList,
      speech,
      readAnnouncesFreeTime: () => announcesFreeTimeRef.current,
    });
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
    announcesFreeTimeRef.current = settings?.announcesFreeTime ?? true;
  }, [settings]);

  useEffect(() => {
    if (volumes !== null) {
      announcementPlayer.changeVolumes(volumes);
    }
  }, [volumes, announcementPlayer]);
}

function createRunFollower({
  announcementPlayer,
  clock,
  runList,
  speech,
  readAnnouncesFreeTime,
}: RunFollowerInput): () => void {
  const openedAt = clock.now().getTime();
  let day: AnnouncedDay = openingDay;
  let queues: RunQueues = new Map();

  return () => {
    const now = clock.now().getTime();
    const snapshot = runList.getSnapshot();
    const announcesFreeTime = readAnnouncesFreeTime();
    day = followDay(day, snapshot, { now, announcesFreeTime });
    const followed = toFollowedRuns(snapshot, day);
    const { lengths: speechMilliseconds } = speech.getSnapshot().context;
    const { defaultSoundMilliseconds } = announcementPlayer;
    const sounds = { speechMilliseconds, defaultSoundMilliseconds };
    queues = followRuns(queues, followed, { openedAt, now, sounds });
    announcementPlayer.follow({
      sounds: listPlannedSounds(queues),
      nextTexts: listNextTexts(followed, sounds),
      isRunGoing: isSoundAhead(followed),
    });
  };
}
