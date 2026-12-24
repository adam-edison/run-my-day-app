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
const HARNESS_SCRIPTS = ['test:boundary', 'test:e2e'];

export interface TestRun {
  script: string;
  files: string[];
  isRunByHarness: boolean;
}

export function planTestRuns(changedFiles: string[]): TestRun[] {
  const tests = changedFiles.flatMap(file => {
    const script = findScript(file);
    return script === undefined ? [] : [{ script, file: toScriptPath(script, file) }];
  });
  const runs = SCRIPT_ORDER.map(script => ({
    script,
    files: tests.filter(test => test.script === script).map(test => test.file),
    isRunByHarness: HARNESS_SCRIPTS.includes(script),
  }));
  return runs.filter(run => run.files.length > 0);
}

function findScript(file: string): string | undefined {
  const kind = TEST_KIND.exec(file)?.[1];

  if (kind === undefined) {
    return undefined;
  }

  return file.startsWith(SELF_HOSTING_FOLDER) ? 'test:self-hosting' : `test:${kind}`;
}

function toScriptPath(script: string, file: string): string {
  return script === 'test:component' ? file.replace(CLIENT_FOLDER, '') : file;
}
