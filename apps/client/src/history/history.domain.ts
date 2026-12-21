import CircleCheck from 'lucide-react-native/icons/circle-check';
import Layers from 'lucide-react-native/icons/layers';
import MessageSquare from 'lucide-react-native/icons/message-square';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SquareCheck from 'lucide-react-native/icons/square-check';
import type {
  HistoryDay,
  HistoryEntry,
  HistoryFilter,
  HistoryKindFilter,
  HistoryRange,
  HistoryValue,
} from '@run-my-day/core/history-screen';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export const historyKindIcons = {
  routine: RefreshCw,
  task: SquareCheck,
  step: CircleCheck,
  group: Layers,
  comment: MessageSquare,
};

export interface HistoryApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface HistoryDaysProps {
  days: HistoryDay[];
  onOpenEntry: (id: string) => void;
}

export interface HistoryKindIconProps {
  kind: HistoryEntry['kind'];
}

export interface HistoryFieldValueProps {
  value: HistoryValue;
}

export interface HistoryEntryDialogProps {
  entry: HistoryEntry | null;
  isOpen: boolean;
  onClose: () => void;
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
