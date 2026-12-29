import {
  followRuns,
  isSoundAhead,
  listPlannedSounds,
  type RunQueues,
} from '@run-my-day/core/announcement';
import { listRunStates, type RunListActor } from '@run-my-day/core/routine-run';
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
      announcementPlayer.follow({ sounds: [], isRunGoing: false });
    };
  }, [runList, speech, announcementPlayer, clock]);
}

function createRunFollower(
  { announcementPlayer, clock }: Pick<AppClients, 'announcementPlayer' | 'clock'>,
  runList: RunListActor,
  speech: SpeechPreparationActor
): () => void {
  const { defaultSoundMilliseconds } = announcementPlayer;
  let openedAt = clock.now().getTime();
  let wasClosed = runList.getSnapshot().matches('closed');
  let queues: RunQueues = new Map();

  return () => {
    const now = clock.now().getTime();
    const snapshot = runList.getSnapshot();
    const isClosed = snapshot.matches('closed');
    openedAt = wasClosed && !isClosed ? now : openedAt;
    wasClosed = isClosed;
    const followed = { runs: listRunStates(snapshot), background: snapshot.context.background };
    const { lengths: speechMilliseconds } = speech.getSnapshot().context;
    const sounds = { speechMilliseconds, defaultSoundMilliseconds };
    queues = followRuns(queues, followed, { openedAt, now, sounds });
    const isRunGoing = isSoundAhead(followed);
    announcementPlayer.follow({ sounds: listPlannedSounds(queues), isRunGoing });
  };
}
