import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { AppConfig } from '../../../src/app-config.domain';
import { LoggerClient } from '../../../src/logging/logger.client';
import { LogDestinationFake } from '../../_fakes/logging/log-destination.fake';

const SCHEMA_PATH = join(import.meta.dirname, '..', '..', '..', '..', '..', '.env.schema');

export function createLoggerClient(config: AppConfig): [LoggerClient, LogDestinationFake] {
  const logDestination = new LogDestinationFake();
  const loggerClient = new LoggerClient({ config, logDestination });
  return [loggerClient, logDestination];
}

export function readLogEntries(logDestination: LogDestinationFake): unknown[] {
  return logDestination.lines.map(line => JSON.parse(line));
}

export function readSchemaLogLevels(): string[] {
  const schema = readFileSync(SCHEMA_PATH, 'utf8');
  const match = /@type=enum\(([^)]*)\).*\nLOG_LEVEL=/.exec(schema);
  assert(match !== null, 'Expected an enum type above LOG_LEVEL in .env.schema');
  const [, levels = ''] = match;
  return levels.split(', ');
}

export function listLoggerClientMethods(): string[] {
  const propertyNames = Object.getOwnPropertyNames(LoggerClient.prototype);
  return propertyNames.filter(propertyName => propertyName !== 'constructor');
}
