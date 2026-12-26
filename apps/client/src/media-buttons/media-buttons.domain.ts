import type {
  MediaAction,
  MediaButtonName,
  RunNotification,
  SaveMediaButtonRequest,
} from '@run-my-day/core/media-buttons';

import type { useMenuAnchor } from '../layout/hooks/use-menu-anchor.hook';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface MediaSessionInterface {
  start(onPress: (button: MediaButtonName) => void): () => void;
  offerButtons(buttons: MediaButtonName[]): void;
  show(notification: RunNotification): void;
}

export interface MediaButtonsApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface MediaButtonFieldProps {
  button: MediaButtonName;
  action: MediaAction;
  isDisabled: boolean;
  onChoose: (request: SaveMediaButtonRequest) => void;
}

export interface MediaActionMenuProps {
  label: string;
  chosen: MediaAction['type'];
  menu: ReturnType<typeof useMenuAnchor>;
  onChoose: (type: MediaAction['type']) => void;
}
