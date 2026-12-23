import { readFileSync } from 'node:fs';

import type { HarnessSettings } from './harness.domain';
import { HarnessError } from './harness.error';

interface SettingsValue {
  record: Record<string, unknown>;
  key: string;
  label: string;
  path: string;
}

export function readSettingsFile(path: string): HarnessSettings {
  const settings = parseSettings(path);
  const project = readObject({ record: settings, key: 'buildOrderProject', label: '', path });
  const projectValue = { record: project, path };
  return {
    developerAccount: readText({ record: settings, key: 'developerAccount', label: '', path }),
    buildOrderProject: {
      owner: readText({ ...projectValue, key: 'owner', label: 'buildOrderProject.' }),
      number: readWholeNumber({ ...projectValue, key: 'number', label: 'buildOrderProject.' }),
      statusFieldId: readWholeNumber({
        ...projectValue,
        key: 'statusFieldId',
        label: 'buildOrderProject.',
      }),
    },
  };
}

function parseSettings(path: string): Record<string, unknown> {
  let parsed: unknown;

  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw new HarnessError(`Cannot read the harness settings file ${path}. It must hold JSON.`);
  }

  if (!isObject(parsed)) {
    throw new HarnessError(`The harness settings file ${path} must hold a JSON object.`);
  }

  return parsed;
}

function readObject(value: SettingsValue): Record<string, unknown> {
  const found = value.record[value.key];

  if (!isObject(found)) {
    throw describeWrongValue(value, 'an object');
  }

  return found;
}

function readText(value: SettingsValue): string {
  const found = value.record[value.key];

  if (typeof found !== 'string' || found.trim() === '') {
    throw describeWrongValue(value, 'a text value');
  }

  return found;
}

function readWholeNumber(value: SettingsValue): number {
  const found = value.record[value.key];

  if (typeof found !== 'number' || !Number.isInteger(found) || found < 1) {
    throw describeWrongValue(value, 'a whole number above 0');
  }

  return found;
}

function describeWrongValue({ key, label, path }: SettingsValue, kind: string): HarnessError {
  return new HarnessError(`The harness settings file ${path} needs "${label}${key}" as ${kind}.`);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
