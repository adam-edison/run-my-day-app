import { relative, resolve } from 'node:path';

import { HarnessError } from './harness.error';
import type { Computer } from './stream-place.domain';

const BOUNDARY_SCRIPT = 'test:boundary';
const BROWSER_SCRIPT = 'test:e2e';
const TOOLS_FOLDER = 'tools/';
const APP_FOLDERS = ['apps/', 'packages/'];
const TEST_FOLDERS = ['apps', 'packages', 'tools', 'e2e'];

export interface TestCommand {
  computer: Computer;
  npmArgs: string[];
  hasTestResults: boolean;
}

interface TestArg {
  text: string;
  isPath: boolean;
}

export function planTestCommands(
  computer: Computer,
  folder: string,
  [script = '', ...testArgs]: string[]
): TestCommand[] {
  if (script !== BOUNDARY_SCRIPT && script !== BROWSER_SCRIPT) {
    throw new HarnessError(
      `Name ${BOUNDARY_SCRIPT} or ${BROWSER_SCRIPT}, and then its test files. ` +
        'Every other test runs with its own package script.'
    );
  }

  const args = readTestArgs(folder, testArgs);

  if (computer === 'macBookPro' || script === BROWSER_SCRIPT) {
    return [
      toCommand(
        computer,
        script,
        args.map(arg => arg.text)
      ),
    ];
  }

  const paths = args.filter(arg => arg.isPath).map(arg => arg.text);
  const options = args.filter(arg => !arg.isPath).map(arg => arg.text);
  const toolsPaths = paths.filter(isToolsPath);
  const appPaths = paths.filter(path => !isToolsPath(path));
  const hasNoPath = paths.length === 0;
  const remotePaths = hasNoPath ? APP_FOLDERS : appPaths;
  const localPaths = hasNoPath ? [TOOLS_FOLDER] : toolsPaths;
  return [
    ...(remotePaths.length === 0
      ? []
      : [toCommand(computer, script, [...options, ...remotePaths])]),
    ...(localPaths.length === 0
      ? []
      : [toCommand('macBookPro', script, [...options, ...localPaths])]),
  ];
}

function readTestArgs(folder: string, testArgs: string[]): TestArg[] {
  return testArgs.map((text, index) => {
    const path = findTestPath(folder, text);

    if (path !== undefined) {
      return { text: path, isPath: true };
    }

    const isOptionValue = testArgs[index - 1]?.startsWith('-') ?? false;

    if (!text.startsWith('-') && !isOptionValue) {
      throw new HarnessError(
        `"${text}" is not a test file of ${folder}. ` +
          'Give the path of each test file, such as apps/server/tests/task/task.boundary.test.ts.'
      );
    }

    return { text, isPath: false };
  });
}

function findTestPath(folder: string, text: string): string | undefined {
  const path = relative(folder, resolve(folder, text));
  const [topFolder = ''] = path.split('/');

  if (!TEST_FOLDERS.includes(topFolder)) {
    return undefined;
  }

  return text.endsWith('/') ? `${path}/` : path;
}

function isToolsPath(path: string): boolean {
  return `${path}/`.startsWith(TOOLS_FOLDER);
}

function toCommand(computer: Computer, script: string, args: string[]): TestCommand {
  const hasTestResults = script === BROWSER_SCRIPT;
  return { computer, npmArgs: ['run', script, '--', ...args], hasTestResults };
}
