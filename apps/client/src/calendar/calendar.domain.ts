import type { CalendarScreenEffects } from '@run-my-day/core/calendar-screen';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface CalendarApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type AuthorizationPageInterface = CalendarScreenEffects;

export interface ParamsNavigation {
  setParams(params: Record<string, undefined>): void;
}
