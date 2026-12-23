import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { runOnComputer } from './computer-shell';
import { HARNESS_LABEL, PACKAGES_LABEL } from './container-part.domain';
import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { quoteForShell, quoteWords } from './shell-text.domain';
import type { Computer } from './stream-place.domain';

const IMAGE_NAME = 'run-my-day-harness';
const NPM_CACHE_VOLUME = 'run-my-day-harness-npm';
const PLAYWRIGHT_PACKAGE = 'node_modules/@playwright/test';
const HASH_LENGTH = 12;

const LOCKS_FOLDER = '../npm-cache';
const WAITING = 'Two other test runs or web builds are running, so this one waits for its turn.';

export const INSTALL_PACKAGES =
  `mkdir -p ${LOCKS_FOLDER} && flock ${LOCKS_FOLDER}/install.lock sh -c ` +
  '"test -f node_modules/.package-lock.json || CI=true npm ci"';

export const WAIT_FOR_TURN = [
  'take_turn() {',
  '  for turn in 1 2; do',
  `    exec 9>${LOCKS_FOLDER}/turn-$turn.lock`,
  '    if flock -n 9; then return 0; fi',
  '  done',
  '  return 1',
  '}',
  `if ! take_turn; then echo '${WAITING}'; until take_turn; do sleep 1; done; fi`,
].join('\n');

export interface SharedParts {
  image: string;
  playwrightVersion: string;
  packagesVolume: string;
}

export function readSharedParts(harness: Harness, folder: string): SharedParts {
  const lockPath = join(folder, 'package-lock.json');
  const lockText = readFileSync(lockPath, 'utf8');
  const lock = JSON.parse(lockText) as { packages: Record<string, { version?: string }> };
  const playwrightVersion = lock.packages[PLAYWRIGHT_PACKAGE]?.version;

  if (playwrightVersion === undefined) {
    throw new HarnessError(`${lockPath} does not name a Playwright version`);
  }

  const imageText = readFileSync(harness.containers.imageFilePath, 'utf8');
  return {
    image: `${IMAGE_NAME}:${hashText(`${imageText}${playwrightVersion}`)}`,
    playwrightVersion,
    packagesVolume: `run-my-day-harness-packages-${hashText(lockText)}`,
  };
}

export function writePartsScript(harness: Harness, parts: SharedParts): string {
  const { image, playwrightVersion, packagesVolume } = parts;
  const label = `${HARNESS_LABEL}=${harness.repositoryFolder}`;
  const imageText = readFileSync(harness.containers.imageFilePath, 'utf8');
  const versionArg = `PLAYWRIGHT_VERSION=${playwrightVersion}`;
  const buildOptions = quoteWords(['--build-arg', versionArg, '--label', label, '--tag', image]);
  const volumeOptions = quoteWords(['--label', label, '--label', `${PACKAGES_LABEL}=true`]);
  return [
    `docker image inspect ${image} >/dev/null 2>&1 ||`,
    `  printf %s ${quoteForShell(imageText)} | docker build --quiet ${buildOptions} - >/dev/null`,
    `docker volume create ${volumeOptions} ${packagesVolume} >/dev/null`,
  ].join('\n');
}

export function listPartsOptions({ packagesVolume }: SharedParts): string[] {
  const volumes = [`${packagesVolume}:/app/node_modules`, `${NPM_CACHE_VOLUME}:/npm-cache`];
  const volumeOptions = volumes.flatMap(volume => ['--volume', volume]);
  return [...volumeOptions, '--env', 'npm_config_cache=/npm-cache'];
}

export async function removeUnusedParts(
  harness: Harness,
  computer: Computer,
  folders: string[]
): Promise<void> {
  const readyFolders = folders.filter(folder => existsSync(join(folder, 'package-lock.json')));
  const parts = readyFolders.map(folder => readSharedParts(harness, folder));
  const used = new Set(parts.flatMap(({ image, packagesVolume }) => [image, packagesVolume]));
  const filter = quoteForShell(`label=${HARNESS_LABEL}=${harness.repositoryFolder}`);
  const packagesFilter = `${filter} --filter label=${PACKAGES_LABEL}`;
  const listScript = [
    `docker image ls --filter ${filter} --format 'image {{.Repository}}:{{.Tag}}'`,
    `docker volume ls --filter ${packagesFilter} --format 'volume {{.Name}}'`,
  ].join('\n');
  const output = await runOnComputer(harness, computer, { script: listScript });
  const listed = output.split('\n').filter(line => line !== '');
  const unused = listed.filter(line => !used.has(line.split(' ')[1] ?? ''));
  const removals = unused.map(line => {
    const [kind = '', name = ''] = line.split(' ');
    return `docker ${kind} rm ${quoteForShell(name)} >/dev/null 2>&1 || true`;
  });

  if (removals.length > 0) {
    await runOnComputer(harness, computer, { script: removals.join('\n') });
  }
}

function hashText(text: string): string {
  const hash = createHash('sha256').update(text).digest('hex');
  return hash.slice(0, HASH_LENGTH);
}
