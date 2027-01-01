import type { ChangedArea, ChangeSignal, contract } from '@run-my-day/core/contract';

import type { api } from '../api/api.domain';

export interface ChangeNotice {
  area: ChangedArea;
  clientId: string;
}

export interface UserChange extends ChangeNotice {
  userId: string;
}

export interface ChangeWatch {
  userId: string;
  clientId: string;
}

export interface ChangeNoticeClientInterface {
  publish(change: UserChange): void;
  watch(watch: ChangeWatch): AsyncIteratorObject<ChangeSignal, unknown, void>;
}

export interface DeviceSyncControllerInput {
  signedInUserMiddleware: { signedInApi: ReturnType<typeof api.use> };
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
  changeNoticeClient: ChangeNoticeClientInterface;
}

export const CHANGED_AREAS: Partial<Record<keyof typeof contract, ChangedArea>> = {
  tasks: 'copy',
  routines: 'copy',
  taskViews: 'copy',
  playlists: 'copy',
  blocks: 'copy',
  trackPlays: 'copy',
  labels: 'copy',
  ownSounds: 'copy',
  dayAndTime: 'copy',
  announcementSettings: 'copy',
  defaultSound: 'copy',
  activityLog: 'copy',
  taskComments: 'comments',
  runningDevice: 'runs',
};
