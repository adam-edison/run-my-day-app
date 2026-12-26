const TEST_RUNNERS = ['vitest', 'jest'];
const PACKAGE_MANAGERS = ['npm', 'pnpm', 'yarn'];
const PACKAGE_RUNNERS = ['npx', 'bunx'];
const INTERPRETERS = ['node', 'tsx', 'bun', 'python', 'python3', 'sh', 'bash', 'zsh'];
const SHELL_WORDS = ['do', 'then', 'else', 'if', 'while', 'until', '!', '{'];
const WRAPPERS = [
  'time',
  'env',
  'nohup',
  'exec',
  'command',
  'timeout',
  'nice',
  'caffeinate',
  'xargs',
];
const BROWSER_INSTALL = 'test:e2e:install';
const PROJECT_FOLDERS = /(?:^|\/)(?:tools|node_modules|\.agents|\.husky)\//;
const HEREDOC = /<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\s|$)/g;
const QUOTED = /'[^']*'|"(?:[^"\\]|\\.)*"/g;
const INNER_COMMAND = /(?:\s-\w*c|\beval)\s+(?:'([^']*)'|"((?:[^"\\]|\\.)*)")/g;
const DOUBLE_QUOTED = /"(?:[^"\\]|\\.)*"/g;
const SUBSTITUTION = /\$\([^)]*\)|`[^`]*`/g;
const COMMAND_END = /\n|;|&&?|\|\|?|\$\(|[()`]/;
const ASSIGNMENT = /^\w+=/;
const TEST_START_IN_FILE =
  /\b(?:vitest|jest)\b|playwright['",\s]+test\b|\bnpm['",\s]+(?:run['",\s]+)?test\b/;

type ReadScript = (path: string) => string | undefined;
type ProgramCheck = (words: string[], readScript: ReadScript) => boolean;

const PROGRAM_CHECKS = new Map<string, ProgramCheck>([
  ...TEST_RUNNERS.map(name => [name, () => true] as const),
  ...PACKAGE_MANAGERS.map(name => [name, isPackageTest] as const),
  ...PACKAGE_RUNNERS.map(name => [name, isRunnerTest] as const),
  ...INTERPRETERS.map(name => [name, isTestScript] as const),
  ...[...SHELL_WORDS, ...WRAPPERS].map(name => [name, isWrappedTest] as const),
  ['playwright', words => words.includes('test')],
]);

export function hasTestStart(command: string, readScript: ReadScript): boolean {
  const text = command.replace(HEREDOC, ' $3\n');
  const parts = text.replace(QUOTED, simplifyQuoted).split(COMMAND_END);
  return (
    parts.some(part => isTestStart(part.split(/\s+/).filter(Boolean), readScript)) ||
    listInnerCommands(text).some(inner => hasTestStart(inner, readScript))
  );
}

function simplifyQuoted(quoted: string): string {
  const content = quoted.slice(1, -1);
  return /[\s;&|()`]/.test(content) ? 'QUOTED' : content;
}

function listInnerCommands(text: string): string[] {
  const shellTexts = [...text.matchAll(INNER_COMMAND)].map(
    ([, single, double]) => single ?? double
  );
  const doubleQuoted = text.match(DOUBLE_QUOTED) ?? [];
  const substitutions = doubleQuoted.flatMap(quoted => quoted.match(SUBSTITUTION) ?? []);
  return [...shellTexts, ...substitutions].filter(inner => inner !== undefined);
}

function isTestStart([path = '', ...rest]: string[], readScript: ReadScript): boolean {
  if (ASSIGNMENT.test(path)) {
    return isTestStart(rest, readScript);
  }

  const name = path.split('/').at(-1) ?? '';
  const check = PROGRAM_CHECKS.get(name) ?? isTestAfterSeparator;
  return check(rest, readScript);
}

function isWrappedTest(words: string[], readScript: ReadScript): boolean {
  return words.some((_, index) => isTestStart(words.slice(index), readScript));
}

function isTestAfterSeparator(words: string[], readScript: ReadScript): boolean {
  const separator = words.indexOf('--');
  return separator !== -1 && isTestStart(words.slice(separator + 1), readScript);
}

function isRunnerTest(words: string[], readScript: ReadScript): boolean {
  return isTestStart(dropOptions(words), readScript);
}

function isPackageTest(words: string[], readScript: ReadScript): boolean {
  const execIndex = words.indexOf('exec');
  return execIndex === -1
    ? words.some(isTestScriptName)
    : isRunnerTest(words.slice(execIndex + 1), readScript);
}

function isTestScriptName(word: string): boolean {
  return ['test', 't'].includes(word) || (word.startsWith('test:') && word !== BROWSER_INSTALL);
}

function isTestScript(words: string[], readScript: ReadScript): boolean {
  const [path = '', ...rest] = dropOptions(words);

  if (words.includes('--test') || /node_modules\/(?:.*\/)?(?:vitest|jest)\b/.test(path)) {
    return true;
  }

  if (/node_modules\/(?:.*\/)?playwright\b/.test(path)) {
    return rest.includes('test');
  }

  const isAgentScript = path !== '' && !PROJECT_FOLDERS.test(path);
  return isAgentScript && TEST_START_IN_FILE.test(readScript(path) ?? '');
}

function dropOptions(words: string[]): string[] {
  const start = words.findIndex(word => !word.startsWith('-'));
  return start === -1 ? [] : words.slice(start);
}
