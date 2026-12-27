import type { CalendarStatus } from '@run-my-day/core/calendar';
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
  isBusy: boolean;
  onChooseBlocksCalendar: (calendarId: string) => void;
  onDisconnect: () => void;
}

export interface BlocksCalendarRowProps {
  status: Extract<CalendarStatus, { state: 'connected' }>;
  isDisabled: boolean;
  onChoose: (calendarId: string) => void;
}

export interface CalendarLineProps {
  text: string;
}

export interface LastReadRowProps {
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
