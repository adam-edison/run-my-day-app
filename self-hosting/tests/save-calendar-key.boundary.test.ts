import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { runCommand } from './_fixtures/docker-commands';
import {
  addProgram,
  createInstallFolder,
  readNewKey,
  runCreateSettings,
} from './_fixtures/install-folder';

const QUESTION = 'Did you save the key in a secure location? (y/N): ';
const RISK = 'nobody can ever read the saved Google Calendar connections again';

let folder: string;

beforeEach(() => {
  folder = createInstallFolder();
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

describe('the question that follows a new calendar key', () => {
  it.each(['y', 'Y', 'yes'])('ends after the answer %s', answer => {
    const { exitCode, output } = runCreateSettings(folder, { input: `${answer}\n` });

    expect(exitCode).toBe(0);
    expect(output).toContain('Save a copy of the key in your password manager now.');
    expect(output.split(QUESTION)).toHaveLength(2);
    expect(output).not.toContain(RISK);
  });

  it('explains the risk and asks again after each answer that is not yes', () => {
    const { exitCode, output } = runCreateSettings(folder, { input: 'n\n\nlater\ny\n' });

    expect(exitCode).toBe(0);
    expect(output.split(QUESTION)).toHaveLength(5);
    expect(output.split(RISK)).toHaveLength(4);
  });

  it('ends with a reminder when nobody can answer', () => {
    const { exitCode, output } = runCreateSettings(folder, { input: '' });

    expect(exitCode).toBe(0);
    expect(output.split(QUESTION)).toHaveLength(2);
    expect(output).toContain('Nobody answered. Save the key before you connect Google Calendar.');
  });
});

describe('the command that copies the calendar key', () => {
  it.each([
    { system: 'Darwin', settings: {}, clipboard: 'pbcopy' },
    { system: 'MINGW64_NT-10.0', settings: {}, clipboard: 'clip.exe' },
    { system: 'Linux', settings: { WSL_DISTRO_NAME: 'Ubuntu' }, clipboard: 'clip.exe' },
    { system: 'Linux', settings: { WAYLAND_DISPLAY: 'wayland-0' }, clipboard: 'wl-copy' },
    { system: 'Linux', settings: { DISPLAY: ':0' }, clipboard: 'xclip -selection clipboard' },
  ])('ends with $clipboard on $system with $settings', ({ system, settings, clipboard }) => {
    addProgram({ folder, name: 'wl-copy', script: 'exit 0' });
    addProgram({ folder, name: 'xclip', script: 'exit 0' });
    const env = addProgram({ folder, name: 'uname', script: `echo ${system}` });

    const { output } = runCreateSettings(folder, { env: { ...env, ...settings }, input: 'y\n' });

    expect(output).toContain('To copy the key, run this command in another terminal window:');
    expect(output).toContain(` | tr -d '\\n' | ${clipboard}\n`);
  });

  it('puts exactly the key on the clipboard', () => {
    addProgram({ folder, name: 'uname', script: 'echo Darwin' });
    const copiedPath = join(folder, 'copied');
    const env = addProgram({ folder, name: 'pbcopy', script: `cat > "${copiedPath}"` });
    const { output } = runCreateSettings(folder, { env, input: 'y\n' });
    const copyCommand = /^ {2}(sed .*)$/m.exec(output)?.[1] ?? '';

    runCommand({ command: 'sh', commandArgs: ['-c', copyCommand], cwd: '/', env });

    const key = readNewKey(readFileSync(join(folder, '.env'), 'utf8'));
    expect(readFileSync(copiedPath, 'utf8')).toBe(key);
  });

  it('only shows the key on a Linux server without a clipboard', () => {
    const env = addProgram({ folder, name: 'uname', script: 'echo Linux' });
    const { output } = runCreateSettings(folder, { env, input: 'y\n' });
    const showCommand = /^ {2}(sed .*)$/m.exec(output)?.[1] ?? '';

    const shown = runCommand({ command: 'sh', commandArgs: ['-c', showCommand], cwd: '/', env });

    const key = readNewKey(readFileSync(join(folder, '.env'), 'utf8'));
    expect(output).toContain('To show the key, run this command in another terminal window:');
    expect(shown.output).toBe(`${key}\n`);
  });
});
