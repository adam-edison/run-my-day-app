import { HarnessError } from './harness.error';
import type { Computer } from './stream-place.domain';

const BOUNDARY_SCRIPT = 'test:boundary';
const BROWSER_SCRIPT = 'test:e2e';
const TOOLS_FOLDER = 'tools/';
const APP_FOLDERS = ['apps/', 'packages/'];

export interface TestCommand {
  computer: Computer;
  npmArgs: string[];
  hasTestResults: boolean;
}

export function planTestCommands(
  computer: Computer,
  [script = '', ...testArgs]: string[]
): TestCommand[] {
  if (script !== BOUNDARY_SCRIPT && script !== BROWSER_SCRIPT) {
    throw new HarnessError(
      `Name ${BOUNDARY_SCRIPT} or ${BROWSER_SCRIPT}, and then its test files. ` +
        'Every other test runs with its own package script.'
    );
  }

  if (computer === 'macBookPro' || script === BROWSER_SCRIPT) {
    return [toCommand(computer, script, testArgs)];
  }

  const paths = testArgs.filter(isPath);
  const options = testArgs.filter(arg => !isPath(arg));
  const toolsPaths = paths.filter(path => path.startsWith(TOOLS_FOLDER));
  const appPaths = paths.filter(path => !path.startsWith(TOOLS_FOLDER));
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

function isPath(arg: string): boolean {
  return !arg.startsWith('-') && (arg.includes('/') || arg.endsWith('.ts'));
}

function toCommand(computer: Computer, script: string, args: string[]): TestCommand {
  const hasTestResults = script === BROWSER_SCRIPT;
  return { computer, npmArgs: ['run', script, '--', ...args], hasTestResults };
}
