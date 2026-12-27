import { createActor, waitFor } from 'xstate';

import {
  createMediaButtonsScreenMachine,
  type MediaButtonsApiInterface,
} from '../../../src/media-buttons-screen/media-buttons-screen';

export async function openMediaButtonsPage(mediaButtonsApi: MediaButtonsApiInterface) {
  const page = createActor(createMediaButtonsScreenMachine(mediaButtonsApi));
  page.start();
  await waitFor(page, snapshot => snapshot.matches('ready'));
  return page;
}
