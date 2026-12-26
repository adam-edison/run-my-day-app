import {
  type MediaButtonName,
  mediaButtonNames,
  toMediaRunEvents,
  toRunNotification,
} from '@run-my-day/core/media-buttons';
import { useEffect, useEffectEvent } from 'react';

import { useAppClients } from '../../app.context';
import { useMediaButtonChoices } from '../../media-buttons/hooks/use-media-button-choices.hook';
import { useRunningRoutine, useRunScreenOn } from './use-routine-run.hook';

const MILLISECONDS_PER_SECOND = 1000;

export function useRunMediaButtons(): void {
  const { mediaSession } = useAppClients();
  const { state, now, isGoing, send } = useRunningRoutine(true);
  const { screenOn } = useRunScreenOn();
  const buttons = useMediaButtonChoices(isGoing);
  const second = Math.floor(now / MILLISECONDS_PER_SECOND);

  const press = useEffectEvent((button: MediaButtonName) => {
    const action = buttons[button];

    if (action.type === 'toggleScreenOn') {
      screenOn.toggle();
    }

    toMediaRunEvents(action, state).forEach(send);
  });

  const showStep = useEffectEvent(() => {
    const notification = toRunNotification(state, now);
    mediaSession.show(notification);
  });

  useEffect(() => {
    if (isGoing) {
      return mediaSession.start(button => press(button));
    }
  }, [mediaSession, isGoing]);

  useEffect(() => {
    if (isGoing) {
      const offered = mediaButtonNames.filter(
        button => button === 'playPause' || buttons[button].type !== 'doNothing'
      );
      mediaSession.offerButtons(offered);
    }
  }, [mediaSession, isGoing, buttons]);

  useEffect(() => {
    if (isGoing) {
      showStep();
    }
  }, [isGoing, state, second]);
}
