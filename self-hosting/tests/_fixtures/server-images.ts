import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { join, resolve } from 'node:path';

import { runCommand } from './docker-commands';

const REPOSITORY_FOLDER = resolve(import.meta.dirname, '../../..');
const RUN_NAME_BYTES = 4;
const MIGRATIONS_PATH = '/app/apps/server/drizzle';

export const runName = randomBytes(RUN_NAME_BYTES).toString('hex');
export const IMAGE = 'run-my-day-server';
export const FIRST_VERSION = `0.0.1-test.${runName}`;
export const SECOND_VERSION = `0.0.2-test.${runName}`;
export const SECOND_IMAGE = `${IMAGE}:${SECOND_VERSION}`;

export function buildTestImages(): void {
  const buildScript = join(REPOSITORY_FOLDER, 'self-hosting/build-image.sh');
  const firstBuild = runCommand({ command: 'sh', commandArgs: [buildScript, FIRST_VERSION] });
  assert.equal(firstBuild.exitCode, 0, firstBuild.output);
  const input = `FROM ${IMAGE}:${FIRST_VERSION}
USER root
COPY <<'SQL' ${MIGRATIONS_PATH}/29991231235959_self_hosting_update/migration.sql
CREATE TABLE self_hosting_update (id integer PRIMARY KEY);
SQL
USER node
`;
  const secondBuild = runCommand({
    command: 'docker',
    commandArgs: ['build', '--tag', SECOND_IMAGE, '-'],
    input,
  });
  assert.equal(secondBuild.exitCode, 0, secondBuild.output);
}

export function removeTestImages(): void {
  for (const image of [`${IMAGE}:${FIRST_VERSION}`, SECOND_IMAGE]) {
    const inspection = runCommand({ command: 'docker', commandArgs: ['image', 'inspect', image] });
    if (inspection.exitCode === 0) {
      const result = runCommand({ command: 'docker', commandArgs: ['image', 'rm', image] });
      assert.equal(result.exitCode, 0, result.output);
    }
  }
}
