import type {
  HistoryDay,
  HistoryFilter,
  HistoryKindFilter,
  HistoryRange,
} from '@run-my-day/core/history-screen';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface HistoryApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface HistoryDaysProps {
  days: HistoryDay[];
}

export interface HistoryFiltersProps {
  filter: HistoryFilter;
  onSearch: (search: string) => void;
  onChooseKind: (kind: HistoryKindFilter) => void;
  onChooseRange: (range: HistoryRange) => void;
}

export interface HistoryRangeMenuProps {
  isOpen: boolean;
  range: HistoryRange;
  onChoose: (range: HistoryRange) => void;
  onClose: () => void;
}
