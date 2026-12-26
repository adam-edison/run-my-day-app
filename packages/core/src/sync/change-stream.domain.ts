import type { ChangedArea, ChangeSignal } from '../contract/device-sync.domain';

export type WatchEnd = 'ended' | 'sessionRejected';

export interface ChangeStreamInterface {
  watch(onSignal: (signal: ChangeSignal) => void, signal: AbortSignal): Promise<WatchEnd>;
}

export interface ChangeStreamEffects {
  noticeChange(area: ChangedArea): void;
}

export interface ChangeStreamContext {
  retryCount: number;
}

export type ChangeStreamEvent =
  | { type: 'connectRequested' }
  | { type: 'watchStopped' }
  | { type: 'signalReceived'; signal: ChangeSignal }
  | { type: 'streamEnded' }
  | { type: 'sessionRejected' };

export interface ChangeStreamMachineTypes {
  context: ChangeStreamContext;
  events: ChangeStreamEvent;
}
