import type { LogDetails, LoggerClientInterface } from '../../../src/logging/logging.domain';

export interface LoggedLine {
  level: keyof LoggerClientInterface;
  message: string;
  details: LogDetails;
}
