import type { Computer } from './stream-place.domain';
import { toScriptPath, type TestRun } from './test-kinds.domain';

const BROWSER_SCRIPT = 'test:e2e';
const CONTAINER_SCRIPTS = ['test:boundary', BROWSER_SCRIPT];
const LIGHT_SCRIPTS = ['test:unit', 'test:api', 'test:component'];
const TOOLS_FOLDER = 'tools/';

export interface TestCommand {
  computer: Computer;
  npmArgs: string[];
  hasTestResults: boolean;
  needsTurn: boolean;
}

export function planTestCommands(computer: Computer, { script, files }: TestRun): TestCommand[] {
  if (computer === 'macBookPro' || !CONTAINER_SCRIPTS.includes(script)) {
    return [toCommand('macBookPro', script, files)];
  }

  const toolsFiles = files.filter(isToolsFile);
  const appFiles = files.filter(file => !isToolsFile(file));
  return [
    ...(appFiles.length === 0 ? [] : [toCommand(computer, script, appFiles)]),
    ...(toolsFiles.length === 0 ? [] : [toCommand('macBookPro', script, toolsFiles)]),
  ];
}

function isToolsFile(file: string): boolean {
  return file.startsWith(TOOLS_FOLDER);
}

function toCommand(computer: Computer, script: string, files: string[]): TestCommand {
  return {
    computer,
    npmArgs: ['run', script, '--', ...files.map(toScriptPath)],
    hasTestResults: script === BROWSER_SCRIPT,
    needsTurn: !LIGHT_SCRIPTS.includes(script),
  };
}
