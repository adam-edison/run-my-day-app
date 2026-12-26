import type { SnapshotFrom } from 'xstate';

import type { MediaButtons, SaveMediaButtonRequest } from '../media-buttons/media-buttons.domain';
import type { createMediaButtonsScreenMachine } from './media-buttons-screen.machine';

export interface MediaButtonsApiInterface {
  readMediaButtons(signal: AbortSignal): Promise<MediaButtons>;
  saveMediaButton(request: SaveMediaButtonRequest, signal: AbortSignal): Promise<MediaButtons>;
}

export interface MediaButtonsScreenContext {
  buttons: MediaButtons;
  request: SaveMediaButtonRequest | null;
  hasSaveFailed: boolean;
}

export type MediaButtonsScreenEvent =
  { type: 'retried' } | { type: 'refreshed' } | ({ type: 'chosen' } & SaveMediaButtonRequest);

export type MediaButtonsScreenSnapshot = SnapshotFrom<
  ReturnType<typeof createMediaButtonsScreenMachine>
>;

export interface MediaButtonsScreenState {
  phase: MediaButtonsScreenSnapshot['value'];
  buttons: MediaButtons;
  hasSaveFailed: boolean;
}
