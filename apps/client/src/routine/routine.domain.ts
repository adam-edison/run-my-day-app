import type { Routine } from '@run-my-day/core/routine';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface RoutineApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type RoutineListView = 'loading' | 'loadFailed' | 'empty' | 'routines';

export interface RoutineListProps {
  view: RoutineListView;
  routines: Routine[];
  onRetry: () => void;
}

export interface RoutineItemsProps {
  routines: Routine[];
}
