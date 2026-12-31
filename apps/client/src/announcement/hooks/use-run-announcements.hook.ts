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
import { useEffect } from 'react';

import { useAppClients } from '../../app.context';
import type { AppClients } from '../../app.domain';
import { useRunListActor } from '../../routine-run/hooks/use-routine-run.hook';

export function useRunAnnouncements(speech: SpeechPreparationActor): void {
  const { announcementPlayer, clock } = useAppClients();
  const runList = useRunListActor();

  useEffect(() => {
    const follow = createRunFollower({ announcementPlayer, clock }, runList, speech);
    const runs = runList.subscribe(follow);
    const speeches = speech.subscribe(follow);

    return () => {
      runs.unsubscribe();
      speeches.unsubscribe();
      announcementPlayer.follow({ sounds: [], nextTexts: [], isRunGoing: false });
    };
  }, [runList, speech, announcementPlayer, clock]);
}

function createRunFollower(
  { announcementPlayer, clock }: Pick<AppClients, 'announcementPlayer' | 'clock'>,
  runList: RunListActor,
  speech: SpeechPreparationActor
): () => void {
  const { defaultSoundMilliseconds } = announcementPlayer;
  const openedAt = clock.now().getTime();
  let queues: RunQueues = new Map();

  return () => {
    const now = clock.now().getTime();
    const snapshot = runList.getSnapshot();
    const followed = toFollowedRuns(snapshot);
    const { lengths: speechMilliseconds } = speech.getSnapshot().context;
    const sounds = { speechMilliseconds, defaultSoundMilliseconds };
    queues = followRuns(queues, followed, { openedAt, now, sounds });
    announcementPlayer.follow({
      sounds: listPlannedSounds(queues),
      nextTexts: listNextTexts(followed, sounds),
      isRunGoing: isSoundAhead(followed),
    });
  };
}
