import CalendarClock from 'lucide-react-native/icons/calendar-clock';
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
  HistoryListItem,
  HistoryLists,
  HistoryRange,
  HistoryRun,
  HistoryRunPart,
  HistoryValue,
} from '@run-my-day/core/history-screen';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import type { useHistoryScreen } from './hooks/use-history-screen.hook';

export const historyKindIcons = {
  routine: RefreshCw,
  block: CalendarClock,
  task: SquareCheck,
  step: CircleCheck,
  group: Layers,
  comment: MessageSquare,
  category: Folder,
  tag: Tag,
};

export const partRowHeight = 42;

export interface HistoryApiClientInput {
  serverConnection: ServerConnectionInterface;
}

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
  onPressRow: (id: string) => void;
}

export interface HistoryRowProps {
  row: HistoryEntry | HistoryRun;
  isOpen?: boolean;
  isStriped: boolean;
  onPress: (id: string) => void;
}

export interface HistoryRowFrameProps {
  label: string;
  change: string;
  isOpen: boolean | undefined;
  isStriped: boolean;
  style: StyleProp<ViewStyle>;
  onPress: () => void;
  children: ReactNode;
}

export interface HistoryRowNameProps {
  name: string;
  isStrong: boolean;
  isOpen: boolean | undefined;
}

export interface HistoryPartRowProps extends Pick<HistoryListProps, 'onOpenEntry' | 'onPressRow'> {
  part: HistoryRunPart;
  depth: number;
  isOpen: boolean;
  isStriped: boolean;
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

export interface HistoryRangeTitleProps {
  range: HistoryRange;
  onChoose: (range: HistoryRange) => void;
}
