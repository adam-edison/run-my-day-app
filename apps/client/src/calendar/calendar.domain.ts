import type { CalendarStatus, ConnectedCalendarStatus } from '@run-my-day/core/calendar';
import type {
  CalendarMessage,
  CalendarScreenEffects,
  ReadAheadDraft,
} from '@run-my-day/core/calendar-screen';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface CalendarApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type AuthorizationPageInterface = CalendarScreenEffects;

export interface CalendarNoticesProps {
  status: CalendarStatus;
  message: CalendarMessage | null;
  isBusy: boolean;
  onConnect: () => void;
  onRetry: () => void;
}

export interface ConnectRowProps {
  isBusy: boolean;
  onConnect: () => void;
}

export interface ConnectionRowsProps {
  status: CalendarStatus;
  blocksCalendarIds: string[];
  message: CalendarMessage | null;
  isBusy: boolean;
  isChoosing: boolean;
  onToggleBlocksCalendar: (calendarId: string) => void;
  onDisconnect: () => void;
}

export interface BlocksCalendarsRowProps {
  status: ConnectedCalendarStatus;
  chosenIds: string[];
  message: CalendarMessage | null;
  isDisabled: boolean;
  onToggle: (calendarId: string) => void;
}

export interface BlocksCalendarsSheetProps extends BlocksCalendarsRowProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface CalendarCheckRowProps {
  name: string;
  note?: string;
  isChecked: boolean;
  isDisabled: boolean;
  onPress: () => void;
}

export interface CalendarLineProps {
  text: string;
}

export interface LastReadRowProps {
  name: string;
  lastReadAt: string | null;
}

export interface ReadAheadFieldProps {
  daysAhead: number;
  draft: ReadAheadDraft;
  isOpen: boolean;
  isSaving: boolean;
  disabled: boolean;
  onOpen: () => void;
  onChange: (text: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export type ReadAheadDialogProps = Omit<ReadAheadFieldProps, 'daysAhead' | 'disabled' | 'onOpen'>;

export interface ParamsNavigation {
  setParams(params: Record<string, undefined>): void;
}
