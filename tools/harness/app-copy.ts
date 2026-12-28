import { START_HAND_TEST_PATH, writeEntranceCommand } from './app-copy-entrance';
import { runOnComputer } from './computer-shell';
import { APP_COPY_LABEL, HARNESS_LABEL, HTTPS_PORT_LABEL } from './container-part.domain';
import { writeRemovalScript } from './containers';
import { writeSettingsDownload } from './development-settings.domain';
import { runGit } from './git-folder';
import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { withAppTurn, withHeavyTurn } from './heavy-turns';
import {
  INSTALL_PACKAGES,
  listPartsOptions,
  readSharedParts,
  writePartsScript,
} from './shared-parts';
import { quoteForShell, quoteWords } from './shell-text.domain';
import { writeFilePacking } from './source-files';
import type { StreamPlace } from './stream-place.domain';
import { readTailscaleHost, writeSharing } from './tailscale';
import { markComputerUsed } from './used-computers';

const DATABASE_IMAGE = 'postgres:18-alpine';
const DATABASE_PORT = 5432;
const DATABASE_SETTINGS = [
  '-e s/^DATABASE_NAME=/POSTGRES_DB=/p',
  '-e s/^DATABASE_OWNER_USER=/POSTGRES_USER=/p',
  '-e s/^DATABASE_OWNER_PASSWORD=/POSTGRES_PASSWORD=/p',
  '-e /^DATABASE_A/p',
].join(' ');
const STORAGE_IMAGE = 'dxflrs/garage:v2.6.0';
const STORAGE_PORT = 3900;
const STORAGE_BUCKET = 'run-my-day-images';
const STORAGE_COMMAND = '/garage server --single-node --default-bucket';
const STORAGE_SETTINGS = [
  '-e s/^IMAGE_STORAGE_ACCESS_KEY_ID=/GARAGE_DEFAULT_ACCESS_KEY=/p',
  '-e s/^IMAGE_STORAGE_SECRET_ACCESS_KEY=/GARAGE_DEFAULT_SECRET_KEY=/p',
  '-e /^GARAGE_RPC_SECRET=/p',
].join(' ');
const APP_PORT = 3000;
const HAND_TEST_ACCOUNT = {
  name: 'Hand Test',
  email: 'hand-test@example.com',
  password: 'a-long-test-password',
};
const START_CHECKS = 240;
const SECONDS_BETWEEN_CHECKS = 2;
const READY = 'ready';

interface AppCopy extends StreamPlace {
  folder: string;
  name: string;
  worktree: number;
  port: number;
  httpsPort: number;
  address: string;
  appVersion: string;
}

export async function openAppCopy(
  harness: Harness,
  place: StreamPlace,
  folder: string
): Promise<string> {
  const copy = await planAppCopy(harness, place, folder);
  markComputerUsed(harness, place.computer);
  await withAppTurn(harness, place.stream, () =>
    withHeavyTurn(harness, place.computer, async () => {
      await createAppCopy(harness, copy);
      await waitForApp(harness, copy);
    })
  );
  return `${copy.address}${START_HAND_TEST_PATH}`;
}

export async function isAppCopyOpen(harness: Harness, place: StreamPlace): Promise<boolean> {
  const { name, port } = nameAppCopy(place);
  const script = [
    `running=$(docker inspect --format '{{.State.Running}}' ${name}-app 2>/dev/null || true)`,
    `if [ "$running" != true ]; then exit 0; fi`,
    `if curl -fs --max-time 5 -o /dev/null http://localhost:${port}/api/health; then echo ${READY}; fi`,
  ].join('\n');
  const output = await runOnComputer(harness, place.computer, { script, isQuick: true });
  return output.trim() === READY;
}

async function planAppCopy(harness: Harness, place: StreamPlace, folder: string): Promise<AppCopy> {
  const { name, worktree, port } = nameAppCopy(place);
  const httpsPort = 4043 + worktree * 100;
  const address =
    place.computer === 'macMini'
      ? `https://${await readTailscaleHost(harness, place.computer)}:${httpsPort}`
      : `http://localhost:${port}`;
  const commit = await runGit(harness, folder, ['rev-parse', 'HEAD']);
  const appVersion = `${place.appCopyId}-${commit}`;
  return { ...place, folder, name, worktree, port, httpsPort, address, appVersion };
}

function nameAppCopy({
  stream,
  appCopyId,
}: StreamPlace): Pick<AppCopy, 'name' | 'worktree' | 'port'> {
  const worktree = stream + 1;
  const port = 3000 + worktree * 100;
  return { name: `run-my-day-app-${stream}-${appCopyId}`, worktree, port };
}

async function createAppCopy(harness: Harness, copy: AppCopy): Promise<void> {
  const parts = readSharedParts(harness, copy.folder);
  const { name, computer } = copy;
  const labels = quoteWords([
    '--label',
    `${HARNESS_LABEL}=${harness.repositoryFolder}`,
    '--label',
    `${APP_COPY_LABEL}=${copy.appCopyId}`,
  ]);
  const inNetwork = `${labels} --network ${name} --env-file /dev/stdin`;
  const partsOptions = quoteWords(listPartsOptions(parts));
  const script = [
    writePartsScript(harness, parts),
    `settings=$(${writeSettingsDownload(computer, parts.image)})`,
    writeRemovalScript(harness, [`${name}-app`, `${name}-database`, `${name}-storage`]),
    `docker network inspect ${name} >/dev/null 2>&1 || docker network create ${labels} ${name} >/dev/null`,
    `docker volume create ${labels} ${name}-database >/dev/null`,
    `docker volume create ${labels} ${name}-storage >/dev/null`,

    `printf '%s\\n' "$settings" | docker create ${inNetwork} --name ${name}-app ${partsOptions} ` +
      `${writeAppOptions(copy)} ${parts.image} bash -c ${quoteForShell(writeAppStart(copy))} >/dev/null`,
    `docker cp - ${name}-app:/app`,

    `printf '%s\\n' "$settings" | sed -n ${DATABASE_SETTINGS} | docker create ${inNetwork} ` +
      `--name ${name}-database --network-alias database ` +
      `--volume ${name}-database:/var/lib/postgresql ${DATABASE_IMAGE} >/dev/null`,
    `docker cp ${name}-app:/app/docker/database/init/. - | ` +
      `docker cp - ${name}-database:/docker-entrypoint-initdb.d`,

    `printf '%s\\n' "$settings" | sed -n ${STORAGE_SETTINGS} | docker create ${inNetwork} ` +
      `--name ${name}-storage --network-alias storage ` +
      `--env GARAGE_DEFAULT_BUCKET=${STORAGE_BUCKET} ` +
      `--volume ${name}-storage:/var/lib/garage ${STORAGE_IMAGE} ${STORAGE_COMMAND} >/dev/null`,
    `docker cp ${name}-app:/app/docker/garage/garage.toml - | docker cp - ${name}-storage:/etc`,

    `docker start ${name}-database ${name}-storage ${name}-app >/dev/null`,
    ...(computer === 'macMini' ? [writeSharing(harness, copy)] : []),
  ].join('\n');
  await runOnComputer(harness, computer, { input: writeFilePacking(copy.folder), script });
}

function writeAppStart({ port, appVersion }: AppCopy): string {
  return [
    'set -e',
    `${writeEntranceCommand({ port, appPort: APP_PORT, appVersion })} &`,
    INSTALL_PACKAGES,
    'npm run build:web',
    'npm run db:migrate --workspace @run-my-day/server',
    'exec npm run start --workspace @run-my-day/server',
  ].join('\n');
}

function writeAppOptions(copy: AppCopy): string {
  const { computer, worktree, port, httpsPort, address } = copy;
  const settings = {
    WORKTREE: String(worktree),
    PORT: String(APP_PORT),
    DATABASE_HOST: 'database',
    DATABASE_PORT: String(DATABASE_PORT),
    IMAGE_STORAGE_ENDPOINT: `http://storage:${STORAGE_PORT}`,
    BETTER_AUTH_URL: address,
    ...(computer === 'macMini' ? { TAILSCALE_HOST: new URL(address).hostname } : {}),
  };
  const settingOptions = Object.entries(settings).flatMap(([name, value]) => [
    '--env',
    `${name}=${value}`,
  ]);
  const portLabel = computer === 'macMini' ? ['--label', `${HTTPS_PORT_LABEL}=${httpsPort}`] : [];
  const publish = ['--publish', `127.0.0.1:${port}:${port}`];
  return quoteWords(['--init', ...portLabel, ...publish, ...settingOptions]);
}

async function waitForApp(harness: Harness, copy: AppCopy): Promise<void> {
  const { name, port, address, computer } = copy;
  const local = `http://localhost:${port}`;
  const account = quoteForShell(JSON.stringify(HAND_TEST_ACCOUNT));
  const headers = `-H 'Origin: ${address}' -H 'Content-Type: application/json'`;
  const signUp = `curl -s -o /dev/null -w '%{http_code}' ${headers} -d ${account} ${local}/api/auth/sign-up/email`;
  const script = [
    `for _ in $(seq ${START_CHECKS}); do`,
    `  if curl -fs --max-time 5 -o /dev/null ${local}/api/health; then`,
    `    echo ${READY} "$(${signUp})"`,
    '    exit 0',
    '  fi',
    `  if [ "$(docker inspect --format '{{.State.Running}}' ${name}-app)" != true ]; then break; fi`,
    `  sleep ${SECONDS_BETWEEN_CHECKS}`,
    'done',
    `docker logs --tail 20 ${name}-app 2>&1`,
  ].join('\n');
  const output = await runOnComputer(harness, computer, { script });

  if (!output.startsWith(READY)) {
    throw new HarnessError(`The app copy did not start. Its last lines are:\n${output.trim()}`);
  }

  const signUpStatus = output.trim().split(' ')[1];
  const hasAccount = signUpStatus === '200' || signUpStatus === '422';

  if (!hasAccount) {
    throw new HarnessError(
      `The app copy opened at ${address}, but its hand test account was not created. ` +
        `The sign-up gave the HTTP status ${signUpStatus}.`
    );
  }
}
