import type {
  MediaButtonsScreenSnapshot,
  MediaButtonsScreenState,
} from './media-buttons-screen.domain';

export type {
  MediaButtonsApiInterface,
  MediaButtonsScreenState,
} from './media-buttons-screen.domain';
export { createMediaButtonsScreenMachine } from './media-buttons-screen.machine';

export function toMediaButtonsScreenState({
  value,
  context: { buttons, request, hasSaveFailed },
}: MediaButtonsScreenSnapshot): MediaButtonsScreenState {
  const shownButtons =
    request === null ? buttons : { ...buttons, [request.button]: request.action };
  return { phase: value, buttons: shownButtons, hasSaveFailed };
}
