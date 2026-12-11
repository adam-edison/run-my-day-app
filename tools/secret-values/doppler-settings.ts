import { CommitCheckError } from './commit-check.error';
import { runOutsideProgram } from './outside-program';
import type { DopplerSetting, SecretValueCheck } from './secret-value-check.domain';

const DOPPLER_PROJECT = 'run-my-day';
const DOPPLER_CONFIGS = ['dev', 'stg', 'prd'];
const RETRY_LIMIT_ARGS = ['--attempts', '2', '--timeout', '10s'];

export async function readDopplerSettings(check: SecretValueCheck): Promise<DopplerSetting[]> {
  const reads = DOPPLER_CONFIGS.map(config => readConfigSettings(check, config));
  const results = await Promise.allSettled(reads);

  const settings: DopplerSetting[] = [];

  for (const result of results) {
    if (result.status === 'rejected') {
      throw result.reason;
    }
    settings.push(...result.value);
  }

  return settings;
}

async function readConfigSettings(
  check: SecretValueCheck,
  config: string
): Promise<DopplerSetting[]> {
  try {
    const output = await fetchConfigOutput(check, config);

    return parseConfigOutput(output, config);
  } catch (error) {
    throw toDopplerReadError(error, config);
  }
}

function fetchConfigOutput(check: SecretValueCheck, config: string): Promise<Buffer> {
  const downloadArgs = ['secrets', 'download', '--no-file', '--format', 'json'];
  const configArgs = ['--project', DOPPLER_PROJECT, '--config', config];
  const programArgs = [...downloadArgs, ...configArgs, ...RETRY_LIMIT_ARGS];

  const { doppler: program, repositoryFolder: folder } = check;
  return runOutsideProgram({ program, programArgs, folder });
}

function parseConfigOutput(output: Buffer, config: string): DopplerSetting[] {
  const parsedOutput = parseJson(output.toString('utf8'));

  if (!isTextRecord(parsedOutput)) {
    throw new CommitCheckError('the output is not a JSON object of text values');
  }

  const entries = Object.entries(parsedOutput);
  return entries.map(([name, value]) => ({ config, name, value }));
}

function parseJson(text: string): unknown {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed;
  } catch {
    throw new CommitCheckError('the output is not a JSON object of text values');
  }
}

function isTextRecord(candidate: unknown): candidate is Record<string, string> {
  if (typeof candidate !== 'object' || candidate === null) {
    return false;
  }

  if (Array.isArray(candidate)) {
    return false;
  }

  const values = Object.values(candidate);
  return values.every(value => typeof value === 'string');
}

function toDopplerReadError(error: unknown, config: string): unknown {
  if (!(error instanceof CommitCheckError)) {
    return error;
  }

  const subject = `the ${config} Doppler config of the ${DOPPLER_PROJECT} project`;
  const message = `Cannot read ${subject}: ${error.message}. Sign in with: doppler login`;
  return new CommitCheckError(message);
}
