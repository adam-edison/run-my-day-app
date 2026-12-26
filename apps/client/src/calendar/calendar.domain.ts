import type { CalendarScreenEffects, ReadAheadDraft } from '@run-my-day/core/calendar-screen';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface CalendarApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type AuthorizationPageInterface = CalendarScreenEffects;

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
