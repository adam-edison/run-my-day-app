import {
  followRuns,
  isSoundAhead,
  listNextTexts,
  listPlannedSounds,
  type RunQueues,
  toFollowedRuns,
} from '@run-my-day/core/announcement';
import type { SpeechPreparationActor } from '@run-my-day/core/speech-preparation';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { FollowedSounds, RunFollowerInput } from '../announcement.domain';
import { useRunListActor } from '../../routine-run/hooks/use-routine-run.hook';

export function useRunAnnouncements(speech: SpeechPreparationActor): FollowedSounds | null {
  const { announcementPlayer, clock } = useAppClients();
  const runList = useRunListActor();
  const [followed, setFollowed] = useState<FollowedSounds | null>(null);

  useEffect(() => {
    const follow = createRunFollower({ announcementPlayer, clock, runList, speech }, setFollowed);
    const runs = runList.subscribe(follow);
    const speeches = speech.subscribe(follow);

    return () => {
      runs.unsubscribe();
      speeches.unsubscribe();
      announcementPlayer.follow({ sounds: [], nextTexts: [], isRunGoing: false });
    };
  }, [runList, speech, announcementPlayer, clock]);

  return followed;
}

function createRunFollower(
  { announcementPlayer, clock, runList, speech }: RunFollowerInput,
  onFollowed: (followed: FollowedSounds) => void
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
    onFollowed({ snapshot, queues });
  };
}
