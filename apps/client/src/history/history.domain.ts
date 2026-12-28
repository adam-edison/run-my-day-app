import CircleCheck from 'lucide-react-native/icons/circle-check';
import Folder from 'lucide-react-native/icons/folder';
import Layers from 'lucide-react-native/icons/layers';
import MessageSquare from 'lucide-react-native/icons/message-square';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SquareCheck from 'lucide-react-native/icons/square-check';
import Tag from 'lucide-react-native/icons/tag';
import type {
  HistoryEntry,
  HistoryFilter,
  HistoryKindFilter,
  HistoryListItem,
  HistoryLists,
  HistoryRange,
  HistoryValue,
} from '@run-my-day/core/history-screen';
import type { ReactNode } from 'react';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import type { useHistoryScreen } from './hooks/use-history-screen.hook';

export const historyKindIcons = {
  routine: RefreshCw,
  task: SquareCheck,
  step: CircleCheck,
  group: Layers,
  comment: MessageSquare,
  category: Folder,
  tag: Tag,
};

export interface HistoryApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export const historyDayHeaderHeight = 31;

export interface LastHistory {
  lists: HistoryLists;
  keep: (lists: HistoryLists) => void;
}

export interface LastHistoryProviderProps {
  isShown: boolean;
  children: ReactNode;
}

export interface HistoryContentsProps {
  history: ReturnType<typeof useHistoryScreen>;
}

export interface HistoryListProps {
  items: HistoryListItem[];
  filter: HistoryFilter;
  onOpenEntry: (id: string) => void;
}

export interface HistoryDayHeaderProps {
  label: string;
}

export interface HistoryRowProps {
  entry: HistoryEntry;
  isStriped: boolean;
  onOpen: (id: string) => void;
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

export interface HistoryKindFiltersProps {
  kind: HistoryKindFilter;
  onChoose: (kind: HistoryKindFilter) => void;
}

export interface HistoryRangeTitleProps {
  range: HistoryRange;
  onChoose: (range: HistoryRange) => void;
}
