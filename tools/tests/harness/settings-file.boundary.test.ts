import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { readSettingsFile } from '../../harness/settings-file';
import { writeSettingsFile } from '../_fixtures/harness/settings-file';
import { createEmptyFolder } from '../_fixtures/secret-scan-folders';

describe('reading the harness settings file', () => {
  describe('when every value is filled in', () => {
    it('reads the account, the build order, the streams, their sessions, and the Mac mini', async () => {
      const path = await writeSettingsFile(
        JSON.stringify({
          developerAccount: 'someone',
          repository: { owner: 'some-team', name: 'some-app' },
          buildOrderProject: {
            owner: 'some-team',
            number: 9,
            nodeId: 'project-node',
            statusFieldId: 70,
            statusOptionIds: { Todo: 'waiting', 'In Progress': 'started' },
          },
          streams: { macMini: 3, macBookPro: 0 },
          sessions: { model: 'sonnet', effort: 'medium' },
          macMini: { sshAlias: 'small-computer' },
        })
      );

      const settings = readSettingsFile(path);

      expect(settings).toEqual({
        developerAccount: 'someone',
        repository: { owner: 'some-team', repo: 'some-app' },
        buildOrderProject: {
          owner: 'some-team',
          number: 9,
          nodeId: 'project-node',
          statusFieldId: 70,
          statusOptionIds: { Todo: 'waiting', 'In Progress': 'started' },
        },
        streams: { macMini: 3, macBookPro: 0 },
        sessions: { model: 'sonnet', effort: 'medium' },
        macMini: { sshAlias: 'small-computer' },
      });
    });
  });

  it.each([
    ['developerAccount', undefined, 'needs "developerAccount" as a text value.'],
    ['repository', { owner: 'some-team' }, 'needs "repository.name" as a text value.'],
    ['buildOrderProject', undefined, 'needs "buildOrderProject" as an object.'],
    [
      'buildOrderProject',
      { owner: 'some-team', number: '9', statusFieldId: 70 },
      'needs "buildOrderProject.number" as a whole number, 1 or more.',
    ],
    [
      'buildOrderProject',
      { owner: 'some-team', number: 9, nodeId: 'project-node' },
      'needs "buildOrderProject.statusFieldId" as a whole number, 1 or more.',
    ],
    [
      'buildOrderProject',
      {
        owner: 'some-team',
        number: 9,
        nodeId: 'project-node',
        statusFieldId: 70,
        statusOptionIds: { Todo: 'waiting' },
      },
      'needs "buildOrderProject.statusOptionIds.In Progress" as a text value.',
    ],
    [
      'streams',
      { macMini: -1, macBookPro: 0 },
      'needs "streams.macMini" as a whole number, 0 or more.',
    ],
    [
      'streams',
      { macMini: 0, macBookPro: 0 },
      'has wrong "streams". The harness needs at least 1 stream.',
    ],
    [
      'streams',
      { macMini: 5, macBookPro: 4 },
      'has wrong "streams". The harness runs at most 8 streams, not 9.',
    ],
    ['sessions', undefined, 'needs "sessions" as an object.'],
    ['sessions', { effort: 'medium' }, 'needs "sessions.model" as a text value.'],
    [
      'sessions',
      { model: 'sonnet' },
      'needs "sessions.effort" as low, medium, high, xhigh, or max.',
    ],
    [
      'sessions',
      { model: 'sonnet', effort: 'huge' },
      'needs "sessions.effort" as low, medium, high, xhigh, or max.',
    ],
    ['macMini', {}, 'needs "macMini.sshAlias" as a text value.'],
  ])('names a missing or wrong value of %s: %j', async (key, value, problem) => {
    const filled = {
      developerAccount: 'someone',
      repository: { owner: 'some-team', name: 'some-app' },
      buildOrderProject: {
        owner: 'some-team',
        number: 9,
        nodeId: 'project-node',
        statusFieldId: 70,
        statusOptionIds: { Todo: 'waiting', 'In Progress': 'started' },
      },
      streams: { macMini: 3, macBookPro: 0 },
      sessions: { model: 'sonnet', effort: 'medium' },
      macMini: { sshAlias: 'small-computer' },
    };
    const path = await writeSettingsFile(JSON.stringify({ ...filled, [key]: value }));

    expect(() => readSettingsFile(path)).toThrow(`The harness settings file ${path} ${problem}`);
  });

  describe('when the file is not JSON', () => {
    it('says that it must hold JSON', async () => {
      const path = await writeSettingsFile('developerAccount = someone');

      expect(() => readSettingsFile(path)).toThrow(
        `Cannot read the harness settings file ${path}. It must hold JSON.`
      );
    });
  });

  describe('when the file is missing', () => {
    it('says that it cannot be read', async () => {
      const folder = await createEmptyFolder();
      const path = join(folder, 'harness.settings.json');

      expect(() => readSettingsFile(path)).toThrow(
        `Cannot read the harness settings file ${path}. It must hold JSON.`
      );
    });
  });

  describe('when the repository holds its settings file', () => {
    it('can be read', () => {
      const path = join(import.meta.dirname, '../../harness/harness.settings.json');

      const settings = readSettingsFile(path);

      expect(settings.buildOrderProject.number).toBeGreaterThan(0);
    });
  });
});
