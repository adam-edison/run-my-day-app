import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runScript, startContainers, stopContainers } from './_fixtures/docker-commands';
import {
  changeBackupPublicKey,
  changeVersion,
  createSelfHostedInstall,
  removeSelfHostedInstall,
  updateServer,
} from './_fixtures/self-hosted-install';
import {
  buildTestImages,
  removeTestImages,
  SECOND_IMAGE,
  SECOND_VERSION,
} from './_fixtures/server-images';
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

let install: SelfHostedInstall;
let installResult: CommandResult;
let preMigrationBackup: string;

beforeAll(async () => {
  buildTestImages();
  install = await createSelfHostedInstall();
  installResult = startContainers(install);
});

afterAll(() => {
  try {
    removeSelfHostedInstall(install);
  } finally {
    removeTestImages();
  }
});

describe('self-hosted server', () => {
  describe('when the containers start the first time', () => {
    it('serves the web app', async () => {
      const page = await readWebPage(install);
      expect(installResult.exitCode).toBe(0);
      expect(page).toContain('<div id="root">');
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
      expect(emptyPeriod).toBe('10m0s');
      expect(adjustedPeriod).toBe('1m30s');
    });
  });

  describe('when an update to a new version runs', () => {
    it('saves a backup and runs the new version', async () => {
      const firstUser = 'before-backup@example.com';
      expect((await sendSignUp(install, firstUser)).status).toBe(200);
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
      expect(updateResult.exitCode).toBe(0);
      expect(server.image).toBe(SECOND_IMAGE);
    });
  });

  describe('when the backup that the update saved is restored', () => {
    it('signs in only the backed-up account', async () => {
      const firstUser = 'before-backup@example.com';
      const secondUser = 'after-backup@example.com';
      const backupName = preMigrationBackup;
      expect((await sendSignUp(install, secondUser)).status).toBe(200);
      const answers = [backupName, install.privateKey, 'restore'];
      const restoreResult = runScript({ install, scriptName: 'restore.sh', answers });
      const firstSignIn = await sendSignIn(install, firstUser);
      const secondSignIn = await sendSignIn(install, secondUser);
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
      const firstUser = 'before-backup@example.com';
      const answers = [findStartupBackup(install), 'AGE-SECRET-KEY-WRONG', 'restore'];
      const restoreResult = runScript({ install, scriptName: 'restore.sh', answers });
      const startResult = startContainers(install);
      const signIn = await sendSignIn(install, firstUser);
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
      const unusablePublicKey = 'age1unusable';
      changeBackupPublicKey(install, unusablePublicKey);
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
      const invalidPublicKey = 'not-a-public-key';
      changeBackupPublicKey(install, invalidPublicKey);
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
      const firstUser = 'before-backup@example.com';
      changeBackupPublicKey(install, install.publicKey);
      stopContainers(install);
      const startResult = startContainers(install);
      const signIn = await sendSignIn(install, firstUser);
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
      expect(startResult.exitCode).toBe(0);
      expect(containerId).toBe(waitingContainerId);
    });
  });
});
