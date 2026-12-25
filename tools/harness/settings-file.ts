import { readGitHubSettings } from '../github/github-settings';
import {
  parseSettings,
  readChoice,
  readObject,
  readText,
  readWholeNumber,
} from '../github/settings-value';
import type { HarnessSettings } from './harness.domain';
import { HarnessError } from './harness.error';
import { findNumbersProblem, type StreamNumbers } from './stream-place.domain';
import { EFFORT_LEVELS, type SessionOptions } from './stream-session.domain';

export function readSettingsFile(path: string): HarnessSettings {
  const settings = parseSettings(path);
  const macMini = readObject({ record: settings, key: 'macMini', label: '', path });
  return {
    ...readGitHubSettings(path),
    streams: readStreamNumbers(settings, path),
    sessions: readSessionOptions(settings, path),
    macMini: {
      sshAlias: readText({ record: macMini, key: 'sshAlias', label: 'macMini.', path }),
    },
  };
}

function readSessionOptions(settings: Record<string, unknown>, path: string): SessionOptions {
  const record = readObject({ record: settings, key: 'sessions', label: '', path });
  const value = { record, label: 'sessions.', path };
  return {
    model: readText({ ...value, key: 'model' }),
    effort: readChoice({ ...value, key: 'effort' }, EFFORT_LEVELS),
  };
}

function readStreamNumbers(settings: Record<string, unknown>, path: string): StreamNumbers {
  const record = readObject({ record: settings, key: 'streams', label: '', path });
  const value = { record, label: 'streams.', path };
  const numbers = {
    macMini: readWholeNumber({ ...value, key: 'macMini' }, 0),
    macBookPro: readWholeNumber({ ...value, key: 'macBookPro' }, 0),
  };
  const problem = findNumbersProblem(numbers);

  if (problem !== undefined) {
    throw new HarnessError(`The harness settings file ${path} has wrong "streams". ${problem}`);
  }

  return numbers;
}
