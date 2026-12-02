import { type DestinationStream, type Logger, pino } from 'pino';
import pretty from 'pino-pretty';

import type { LogFormat, ServerConfig } from '../config';
import { toLoggedError } from './error-summary';
import { logRedaction } from './log-redaction';

interface LoggerInput {
  config: ServerConfig;
  logDestination: DestinationStream | undefined;
}

export function createLogger({ config, logDestination }: LoggerInput): Logger {
  const { level, format } = config.log;
  const destination = logDestination ?? createFormatDestination(format);
  // eslint-disable-next-line id-denylist -- pino reads the error serializer from the err key
  const serializers = { err: toLoggedError };
  return pino({ level, serializers, redact: logRedaction }, destination);
}

function createFormatDestination(format: LogFormat): DestinationStream {
  if (format === 'pretty') {
    return pretty();
  }

  const stdout = 1;
  return pino.destination(stdout);
}
