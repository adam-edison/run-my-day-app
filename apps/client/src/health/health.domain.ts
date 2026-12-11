import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface HealthApiClientInput {
  serverConnection: ServerConnectionInterface;
}
