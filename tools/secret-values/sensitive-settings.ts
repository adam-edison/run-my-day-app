import { join } from 'node:path';

import { CommitCheckError } from './commit-check.error';
import { runOutsideProgram } from './outside-program';
import type {
  DopplerSetting,
  SecretValueCheck,
  SerializedSetting,
} from './secret-value-check.domain';

const SCHEMA_PATH = '.env.schema';
const SCHEMA_VALUES_CONFIG = 'dev';
const LOAD_ARGS = ['load', '--format', 'json-full', '--agent', '--include-internal'];
const UNREADABLE_OUTPUT = 'the output does not say which settings are sensitive';

export async function readSensitiveNames(
  check: SecretValueCheck,
  settings: DopplerSetting[]
): Promise<Set<string>> {
  try {
    const output = await fetchSchemaOutput(check, settings);

    return parseSensitiveNames(output);
  } catch (error) {
    throw toSchemaReadError(error);
  }
}

function fetchSchemaOutput(check: SecretValueCheck, settings: DopplerSetting[]): Promise<Buffer> {
  const { varlock: program, repositoryFolder: folder } = check;
  const schemaFile = join(folder, SCHEMA_PATH);
  const programArgs = [...LOAD_ARGS, '--skip-cache', '--path', schemaFile];

  const environment = buildSchemaEnvironment(settings);
  return runOutsideProgram({ program, programArgs, folder, environment });
}

function buildSchemaEnvironment(settings: DopplerSetting[]): NodeJS.ProcessEnv {
  const schemaSettings = settings.filter(setting => setting.config === SCHEMA_VALUES_CONFIG);
  const entries = schemaSettings.map(({ name, value }) => [name, value]);
  const values = Object.fromEntries(entries);
  return { ...process.env, ...values, VARLOCK_TELEMETRY_DISABLED: 'true' };
}

function parseSensitiveNames(output: Buffer): Set<string> {
  const entries = parseSerializedEntries(output.toString('utf8'));
  const sensitiveEntries = entries.filter(([, setting]) => setting.isSensitive);
  const names = sensitiveEntries.map(([name]) => name);
  return new Set(names);
}

function parseSerializedEntries(text: string): [string, SerializedSetting][] {
  const parsedOutput = parseJson(text);
  const config = Object(parsedOutput).config;
  const entries = Object.entries<unknown>(Object(config));

  const isReadable = entries.length > 0 && entries.every(hasSensitiveFlag);

  if (!isReadable) {
    throw new CommitCheckError(UNREADABLE_OUTPUT);
  }

  return entries as [string, SerializedSetting][];
}

function parseJson(text: string): unknown {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed;
  } catch {
    throw new CommitCheckError(UNREADABLE_OUTPUT);
  }
}

function hasSensitiveFlag([, setting]: [string, unknown]): boolean {
  return typeof Object(setting).isSensitive === 'boolean';
}

function toSchemaReadError(error: unknown): unknown {
  if (!(error instanceof CommitCheckError)) {
    return error;
  }

  const subject = 'Cannot read which settings are sensitive from the Varlock schema';
  const remedy = 'Check the settings with: npm run settings:check';
  return new CommitCheckError(`${subject}: ${error.message}. ${remedy}`);
}
