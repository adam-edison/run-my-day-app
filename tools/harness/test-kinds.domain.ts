const CLIENT_FOLDER = 'apps/client/';
const SELF_HOSTING_FOLDER = 'self-hosting/';
const TEST_KIND = /\.(unit|api|component|boundary|e2e)\.test\.tsx?$/;
const SCRIPT_ORDER = [
  'test:unit',
  'test:api',
  'test:component',
  'test:boundary',
  'test:self-hosting',
  'test:e2e',
];

export interface TestRun {
  script: string;
  files: string[];
}

export function planTestRuns(files: string[]): TestRun[] {
  const runs = SCRIPT_ORDER.map(script => ({
    script,
    files: files.filter(file => findScript(file) === script),
  }));
  return runs.filter(run => run.files.length > 0);
}

export function isTestFile(file: string): boolean {
  return TEST_KIND.test(file);
}

export function toScriptPath(file: string): string {
  return file.startsWith(CLIENT_FOLDER) && file.includes('.component.test.')
    ? file.slice(CLIENT_FOLDER.length)
    : file;
}

export function toRepositoryPath(file: string): string {
  const isFromClientFolder = file.includes('.component.test.') && !file.startsWith(CLIENT_FOLDER);
  return isFromClientFolder ? `${CLIENT_FOLDER}${file}` : file;
}

function findScript(file: string): string | undefined {
  const kind = TEST_KIND.exec(file)?.[1];

  if (kind === undefined) {
    return undefined;
  }

  const isSelfHostingTest = kind === 'e2e' && file.startsWith(SELF_HOSTING_FOLDER);
  return isSelfHostingTest ? 'test:self-hosting' : `test:${kind}`;
}
