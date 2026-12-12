import type { HistoryDay } from '@run-my-day/core/history-screen';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface HistoryApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface HistoryDaysProps {
  days: HistoryDay[];
}
