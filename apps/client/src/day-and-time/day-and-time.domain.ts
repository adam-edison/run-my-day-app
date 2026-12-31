import type { DayAndTimeDraft, TimeZoneOption } from '@run-my-day/core/day-and-time-screen';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface DayAndTimeApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface DeviceTimeZoneInterface {
  readTimeZone(): string;
}

export interface TimeZoneSheetProps {
  options: TimeZoneOption[];
  selectedValue: string | null;
  isOpen: boolean;
  onChoose: (value: string) => void;
  onClose: () => void;
}

export interface TimeZoneRowProps {
  options: TimeZoneOption[];
  draft: DayAndTimeDraft;
  isDisabled: boolean;
  onChoose: (value: string) => void;
}
