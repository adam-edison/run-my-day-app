import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runScript, startContainers, stopContainers } from './_fixtures/docker-commands';
import {
  buildTestImages,
  changeBackupPublicKey,
  changeVersion,
  createSelfHostedInstall,
  removeSelfHostedInstall,
  SECOND_IMAGE,
  SECOND_VERSION,
  updateServer,
} from './_fixtures/self-hosted-install';
import type { CommandResult, SelfHostedInstall } from './_fixtures/self-hosted-install.domain';
import {
  isServerResponding,
  readWebPage,
  sendSignIn,
  sendSignUp,
} from './_fixtures/server-requests';
import {
  findMaintenanceContainerId,
  findStartupBackup,
  findServiceState,
  listBackupNames,
  readServerAccess,
  readBackupTables,
  listMigrationProbeTables,
  readStartPeriod,
  startMaintenanceBeforeDatabase,
} from './_fixtures/server-state';

const FIRST_USER = 'before-backup@example.com';
const SECOND_USER = 'after-backup@example.com';
const UNUSABLE_PUBLIC_KEY = 'age1unusable';
const INVALID_PUBLIC_KEY = 'not-a-public-key';

let install: SelfHostedInstall;
let installResult: CommandResult;
let preMigrationBackup: string;

beforeAll(async () => {
  buildTestImages();
  install = await createSelfHostedInstall();
  installResult = startContainers(install);
});

afterAll(() => {
  removeSelfHostedInstall(install);
});

describe('self-hosted server', () => {
  describe('when the containers start the first time', () => {
    it('serves the web app', async () => {
      const page = await readWebPage(install);
      expect({ exitCode: installResult.exitCode, page }).toEqual({
        exitCode: 0,
        page: expect.stringContaining('<div id="root">'),
      });
    });

    it('saves a backup at startup', () => {
      expect(listBackupNames(install)).toContain(findStartupBackup(install));
    });

    it('server gets no owner login or backups', () => {
      const serverAccess = readServerAccess(install);
      expect(serverAccess).toEqual({
        ownerAndBackupSettings: [],
        configuredVolumes: undefined,
        hasBackupFolder: false,
      });
    });
  });

  describe('when the start period setting changes', () => {
    it('defaults to 10 minutes and adjusts', () => {
      const emptyPeriod = readStartPeriod(install, '');
      const adjustedPeriod = readStartPeriod(install, '90s');
      expect({ emptyPeriod, adjustedPeriod }).toEqual({
        emptyPeriod: '10m0s',
        adjustedPeriod: '1m30s',
      });
    });
  });

  describe('when an update to a new version runs', () => {
    it('saves a backup and runs the new version', async () => {
      expect((await sendSignUp(install, FIRST_USER)).status).toBe(200);
      expect(listMigrationProbeTables(install)).toBe('');
      stopContainers(install);
      const earlierBackupNames = listBackupNames(install);
      changeVersion(install, SECOND_VERSION);
      const updateResult = startContainers(install);
      const server = findServiceState(install, 'server');
      preMigrationBackup = findStartupBackup(install);
      expect(earlierBackupNames).not.toContain(preMigrationBackup);
      expect(listBackupNames(install)).toContain(preMigrationBackup);
      const tables = readBackupTables(install, preMigrationBackup);
      expect(tables).toContain('TABLE public user');
      expect(tables).not.toContain('self_hosting_update');
      expect(listMigrationProbeTables(install)).toBe('self_hosting_update');
      expect({
        exitCode: updateResult.exitCode,
        image: server.image,
      }).toEqual({ exitCode: 0, image: SECOND_IMAGE });
    });
  });

  describe('when the backup that the update saved is restored', () => {
    it('signs in only the backed-up account', async () => {
      const backupName = preMigrationBackup;
      expect((await sendSignUp(install, SECOND_USER)).status).toBe(200);
      const answers = [backupName, install.privateKey, 'restore'];
      const restoreResult = runScript({ install, scriptName: 'restore.sh', answers });
      const firstSignIn = await sendSignIn(install, FIRST_USER);
      const secondSignIn = await sendSignIn(install, SECOND_USER);
      expect({
        ...restoreResult,
        firstStatus: firstSignIn.status,
        secondStatus: secondSignIn.status,
      }).toEqual({
        exitCode: 0,
        output: expect.stringContaining(`"backupName":"${backupName}"`),
        firstStatus: 200,
        secondStatus: 401,
      });
    });
  });

  describe('when a restore gets the wrong private key', () => {
    it('exits 1 and keeps the account', async () => {
      const answers = [findStartupBackup(install), 'AGE-SECRET-KEY-WRONG', 'restore'];
      const restoreResult = runScript({ install, scriptName: 'restore.sh', answers });
      const startResult = startContainers(install);
      const signIn = await sendSignIn(install, FIRST_USER);
      expect({
        ...restoreResult,
        startExitCode: startResult.exitCode,
        signInStatus: signIn.status,
      }).toEqual({
        exitCode: 1,
        output: expect.stringContaining('The restore did not finish'),
        startExitCode: 0,
        signInStatus: 200,
      });
    });
  });

  describe('when the backup before an update fails', () => {
    it('fails and leaves the server off', async () => {
      changeBackupPublicKey(install, UNUSABLE_PUBLIC_KEY);
      const startResult = updateServer(install, SECOND_VERSION);
      const maintenance = findServiceState(install, 'database-maintenance');
      const server = findServiceState(install, 'server');
      const isResponding = await isServerResponding(install);
      expect({
        ...startResult,
        maintenanceState: maintenance.state,
        maintenanceHealth: maintenance.health,
        serverState: server.state,
        isResponding,
      }).toEqual({
        exitCode: 1,
        output: expect.stringContaining('database-maintenance-1 is unhealthy'),
        maintenanceState: 'running',
        maintenanceHealth: 'unhealthy',
        serverState: 'created',
        isResponding: false,
      });
    });
  });

  describe('when the backup public key is invalid at an update', () => {
    it('fails and leaves the server off', async () => {
      changeBackupPublicKey(install, INVALID_PUBLIC_KEY);
      const startResult = updateServer(install, SECOND_VERSION);
      const server = findServiceState(install, 'server');
      const isResponding = await isServerResponding(install);
      expect({
        exitCode: startResult.exitCode,
        serverState: server.state,
        isResponding,
      }).toEqual({ exitCode: 1, serverState: 'created', isResponding: false });
    });
  });

  describe('when the cause of a failed start is fixed', () => {
    it('starts after docker compose down and up', async () => {
      changeBackupPublicKey(install, install.publicKey);
      stopContainers(install);
      const startResult = startContainers(install);
      const signIn = await sendSignIn(install, FIRST_USER);
      expect({ exitCode: startResult.exitCode, signInStatus: signIn.status }).toEqual({
        exitCode: 0,
        signInStatus: 200,
      });
    });
  });

  describe('when database maintenance starts before PostgreSQL', () => {
    it('waits and then starts without a restart', async () => {
      stopContainers(install);
      const waitingContainerId = await startMaintenanceBeforeDatabase(install);
      const startResult = startContainers(install);
      const containerId = findMaintenanceContainerId(install);
      expect({ exitCode: startResult.exitCode, containerId }).toEqual({
        exitCode: 0,
        containerId: waitingContainerId,
      });
    });
  });
});
