import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface DayAndTimeApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface DeviceTimeZoneInterface {
  readTimeZone(): string;
}
