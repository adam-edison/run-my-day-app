import type { ConnectionState, OfflineCause } from '@run-my-day/core/connection';

export type ConnectionListener = (isOnline: boolean) => void;

export interface ConnectionEventsInterface {
  isOnline(): boolean;
  subscribe(listener: ConnectionListener): () => void;
}

export interface ConnectionView extends ConnectionState {
  markCausesSeen: () => void;
}

export interface OfflineBadgeProps {
  connection: ConnectionView;
}

export interface OfflineReasonsProps {
  isOpen: boolean;
  top: number | null;
  offlineCauses: OfflineCause[];
  onClose: () => void;
}
