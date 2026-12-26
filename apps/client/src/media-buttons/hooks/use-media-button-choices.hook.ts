import { firstMediaButtons, type MediaButtons } from '@run-my-day/core/media-buttons';
import type { MediaButtonsApiInterface } from '@run-my-day/core/media-buttons-screen';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data.domain';

const choiceEvents: DeviceDataEvent[] = ['copyReplaced', 'mediaButtonsSaved'];

export function useMediaButtonChoices(isRunGoing: boolean): MediaButtons {
  const { deviceData, mediaButtonsApi } = useAppClients();
  const [buttons, setButtons] = useState(firstMediaButtons);

  useEffect(() => {
    if (!isRunGoing) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    void readChoices(mediaButtonsApi, signal, setButtons);
    const unsubscribe = deviceData.subscribe(event => {
      if (choiceEvents.includes(event)) {
        void readChoices(mediaButtonsApi, signal, setButtons);
      }
    });

    return () => {
      controller.abort();
      unsubscribe();
    };
  }, [deviceData, mediaButtonsApi, isRunGoing]);

  return buttons;
}

async function readChoices(
  mediaButtonsApi: MediaButtonsApiInterface,
  signal: AbortSignal,
  onRead: (choices: MediaButtons) => void
): Promise<void> {
  const choices = await mediaButtonsApi.readMediaButtons(signal).catch(() => null);

  if (choices !== null && !signal.aborted) {
    onRead(choices);
  }
}
