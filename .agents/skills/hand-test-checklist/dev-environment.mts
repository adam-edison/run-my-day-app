import { readJson, writeJson } from './hand-tests.mts';
import { firstLine, git, reportOnce, type Routine } from './routine.mts';

const SKILL_FOLDERS = ['.agents/skills/', '.claude/skills/'];
const BUILD_SCRIPTS = [['ci'], ['run', 'build:web'], ['run', 'db:migrate']];

interface DevEnvironment {
  commit: string;
}

export async function updateDevEnvironment(routine: Routine): Promise<void> {
  const file = routine.places.devEnvironmentFile;
  try {
    await git(routine, ['fetch', '--quiet', 'origin']);
  } catch (error) {
    const line = `AUTO DEV-ENVIRONMENT FETCH FAILED: ${firstLine(error)}`;
    reportOnce(routine, line, line);
    return;
  }
  const main = await git(routine, ['rev-parse', 'origin/main']);
  const built = readJson<DevEnvironment | undefined>(file, undefined)?.commit;
  const isStarted = routine.hasStartedDevServer;
  if (isStarted && built === main) return;
  const needsBuild = !isStarted || (built && (await changesMoreThanSkills(routine, built, main)));
  if (needsBuild) {
    if (!(await isCheckoutClean(routine, main))) return;
    routine.hasStartedDevServer = true;
    await rebuild(routine, main);
  }
  writeJson(file, { commit: main });
}

async function changesMoreThanSkills(
  routine: Routine,
  built: string,
  main: string
): Promise<boolean> {
  const output = await git(routine, ['diff', '--name-only', built, main]);
  const changed = output.split('\n').filter(Boolean);
  return changed.some(path => !SKILL_FOLDERS.some(folder => path.startsWith(folder)));
}

async function isCheckoutClean(routine: Routine, main: string): Promise<boolean> {
  const checkout = routine.places.mainCheckout;
  const branch = await git(routine, ['branch', '--show-current']);
  const isOnMain = branch === '' || branch === 'main';
  const isClean = !(await git(routine, ['status', '--porcelain']));
  if (isOnMain && isClean) return true;
  const reason = isOnMain ? 'uncommitted changes' : `the branch ${branch} is checked out`;
  reportOnce(
    routine,
    `dev-environment-${main}`,
    `AUTO DEV-ENVIRONMENT SKIPPED: ${reason} in ${checkout}`
  );
  return false;
}

async function rebuild(routine: Routine, main: string): Promise<void> {
  const { tools, places } = routine;
  tools.log(`AUTO DEV-ENVIRONMENT ${main.slice(0, 8)}`);
  try {
    await git(routine, ['switch', '--detach', 'origin/main']);
    for (const script of BUILD_SCRIPTS) await tools.run('npm', script, places.mainCheckout);
    const problem = await tools.restartDevServer();
    const line = problem ? `AUTO DEV-ENVIRONMENT FAILED: ${problem}` : 'AUTO DEV-ENVIRONMENT READY';
    reportOnce(routine, `${main}-${line}`, line);
  } catch (error) {
    tools.log(`AUTO DEV-ENVIRONMENT FAILED: ${firstLine(error)}`);
  }
}
