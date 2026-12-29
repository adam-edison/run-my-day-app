import {
  isSameMusic,
  type MusicPlayerActor,
  type MusicPlayerEvent,
  toMusicPlayerState,
} from '@run-my-day/core/music-player';
import { useSelector } from '@xstate/react';
import { useCallback, useContext, useMemo } from 'react';

import { MusicPlayerContext } from '../music-player.context';
import type { MusicPlayer } from '../music-player.domain';

export function useMusicPlayer(): MusicPlayer {
  const actor = useMusicPlayerActorRef();
  const snapshot = useSelector(actor, current => current, isSameMusic);
  const state = useMemo(() => toMusicPlayerState(snapshot), [snapshot]);
  const send = useCallback((event: MusicPlayerEvent) => actor.send(event), [actor]);
  return { state, send };
}

export function useMusicPlace() {
  const actor = useMusicPlayerActorRef();
  const seconds = useSelector(actor, ({ context }) => context.seconds);
  const seek = useCallback(
    (place: number) => actor.send({ type: 'seekRequested', seconds: place }),
    [actor]
  );
  return { seconds, seek };
}

function useMusicPlayerActorRef(): MusicPlayerActor {
  const actor = useContext(MusicPlayerContext);

  if (actor === null) {
    throw new Error('MusicPlayerContext provider is missing');
  }

  return actor;
}
