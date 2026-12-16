import type { TaskViewChoice, TaskViewPickerPhase } from '@run-my-day/core/task-view-picker';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export const allTasksName = 'All tasks';

export interface TaskViewApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface TaskViewListProps {
  phase: TaskViewPickerPhase;
  allTasksCount: number;
  choices: TaskViewChoice[];
  chosenViewId: string | null;
  find: string;
  onFind: (find: string) => void;
  onChoose: (id: string | null) => void;
  onRetry: () => void;
}

export interface TaskViewTitleProps extends TaskViewListProps {
  chosenName: string;
}

export interface TaskViewRowProps {
  name: string;
  count: number;
  isChosen: boolean;
  onPress: () => void;
}
