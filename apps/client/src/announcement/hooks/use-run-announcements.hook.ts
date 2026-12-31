import {
  followRuns,
  isSoundAhead,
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
import { useRunListActor } from '../../routine-run/hooks/use-routine-run.hook';
import { toChosenSound } from '../default-sound.helpers';
import { useAnnouncementVolumes } from './use-announcement-volumes.hook';
import { useDefaultSound } from './use-default-sound.hook';

export function useRunAnnouncements(speech: SpeechPreparationActor): void {
  const { announcementPlayer, clock } = useAppClients();
  const runList = useRunListActor();
  const defaultSound = useDefaultSound();
  const volumes = useAnnouncementVolumes();
  const followRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const follow = createRunFollower({ announcementPlayer, clock }, runList, speech);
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
}

function createRunFollower(
  { announcementPlayer, clock }: Pick<AppClients, 'announcementPlayer' | 'clock'>,
  runList: RunListActor,
  speech: SpeechPreparationActor
): () => void {
  const openedAt = clock.now().getTime();
  let queues: RunQueues = new Map();

  return () => {
    const now = clock.now().getTime();
    const snapshot = runList.getSnapshot();
    const followed = toFollowedRuns(snapshot);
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
