import assert from 'node:assert/strict';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  BASE_URL,
  buildTestImages,
  createSelfHostedInstall,
  FIRST_VERSION,
  listBackupNames,
  PORT,
  removeSelfHostedInstall,
  runCompose,
  runScript,
  type ScriptResult,
  SECOND_VERSION,
  type SelfHostedInstall,
  sendSignIn,
  sendSignUp,
} from './_fixtures/self-hosted-install';

let install: SelfHostedInstall;
let installResult: ScriptResult;

beforeAll(() => {
  buildTestImages();
  install = createSelfHostedInstall();
  const answers = [FIRST_VERSION, PORT, '', install.backupFolder, 'saved'];
  installResult = runScript({ install, scriptName: 'install.sh', answers });
});

afterAll(() => removeSelfHostedInstall(install));

function findPrivateKey(): string {
  const match = /^AGE-SECRET-KEY-\S+$/m.exec(installResult.output);
  assert(match !== null);
  return match[0];
}

function findNewestBackup(): string {
  const newestBackup = listBackupNames(install).at(-1);
  assert(newestBackup !== undefined);
  return newestBackup;
}

describe('when the install script has run', () => {
  it('reports a running server', () => {
    expect(installResult).toEqual({
      exitCode: 0,
      output: expect.stringContaining(`Run My Day is running at ${BASE_URL}`),
    });
  });

  it('serves the web app', async () => {
    const response = await fetch(BASE_URL);
    const page = await response.text();
    expect(page).toContain('<div id="root">');
  });

  it('has one backup from before the migration', () => {
    const backupNames = listBackupNames(install);
    expect(backupNames).toHaveLength(1);
  });
});

describe('when the install script runs again', () => {
  it('changes nothing', () => {
    const result = runScript({ install, scriptName: 'install.sh', answers: [] });
    expect(result).toEqual({
      exitCode: 1,
      output: expect.stringContaining('A settings file already exists'),
    });
  });
});

describe('when an update and a restore have run', () => {
  it('has the users from the backup', async () => {
    // Sign up one user, then update, so that the update's backup has the user
    await sendSignUp('before-backup@example.com');
    const updateResult = runScript({ install, scriptName: 'update.sh', answers: [SECOND_VERSION] });
    const backupName = findNewestBackup();

    // Sign up another user, then restore the update's backup
    await sendSignUp('after-backup@example.com');
    const restoreAnswers = [backupName, findPrivateKey(), 'restore'];
    const restoreResult = runScript({ install, scriptName: 'restore.sh', answers: restoreAnswers });

    // Only the first user can sign in
    const firstSignIn = await sendSignIn('before-backup@example.com');
    const secondSignIn = await sendSignIn('after-backup@example.com');
    expect({
      updateExitCode: updateResult.exitCode,
      restoreOutput: restoreResult.output,
      firstStatus: firstSignIn.status,
      secondStatus: secondSignIn.status,
    }).toEqual({
      updateExitCode: 0,
      restoreOutput: expect.stringContaining(`Restored ${backupName} with 1 users`),
      firstStatus: 200,
      secondStatus: 401,
    });
  });
});

describe('when a restore gets the wrong private key', () => {
  it('leaves the data unchanged', async () => {
    const answers = [findNewestBackup(), 'AGE-SECRET-KEY-WRONG', 'restore'];
    const result = runScript({ install, scriptName: 'restore.sh', answers });

    // Start the server again, then sign in with the user from before the restore
    runCompose(install, ['up', '--detach', '--wait']);
    const signIn = await sendSignIn('before-backup@example.com');
    expect({ ...result, signInStatus: signIn.status }).toEqual({
      exitCode: 1,
      output: expect.stringContaining('The restore did not finish'),
      signInStatus: 200,
    });
  });
});

describe('when the backup before an update fails', () => {
  it('does not start the server', async () => {
    const brokenEnv = { ...install.env, BACKUP_FOLDER: '/dev/null' };
    const brokenInstall = { ...install, env: brokenEnv };
    const result = runScript({
      install: brokenInstall,
      scriptName: 'update.sh',
      answers: [FIRST_VERSION],
    });
    const isServerRunning = await fetch(BASE_URL).then(
      () => true,
      () => false
    );
    expect({ exitCode: result.exitCode, isServerRunning }).toEqual({
      exitCode: 1,
      isServerRunning: false,
    });
  });
});
