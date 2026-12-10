import { findCommitProblems } from '../../../secret-values/secret-value-check';
import {
  buildCheck,
  createFakeDoppler,
  createFakeProgram,
  createStagedRepository,
} from './secret-value-check';
import type { VarlockBehavior } from './secret-value-check.domain';

const SCHEMA = `# @defaultSensitive=false
# ---

# @sensitive
API_PASSWORD=

# @required
DATABASE_HOST=
`;

const SETTINGS = {
  dev: { API_PASSWORD: 'app-password', DATABASE_HOST: 'localhost' },
  stg: { API_PASSWORD: 'owner-password' },
};

export async function findSafeListProblems(safeList: string): Promise<string[]> {
  const folder = await createSchemaRepository(safeList);
  const dopplerPath = await createFakeDoppler(SETTINGS);
  const check = buildCheck(folder, dopplerPath);
  return findCommitProblems(check);
}

export async function findVarlockProblems(behavior: VarlockBehavior): Promise<string[]> {
  const folder = await createSchemaRepository('localhost\n');
  const dopplerPath = await createFakeDoppler(SETTINGS);
  const check = buildCheck(folder, dopplerPath);
  const { script, timeoutMilliseconds } = behavior;
  const varlockPath = await createFakeProgram('varlock', script);
  const varlock = { path: varlockPath, timeoutMilliseconds };
  return findCommitProblems({ ...check, varlock });
}

export async function findProblemsWithoutDevSettings(): Promise<string[]> {
  const folder = await createSchemaRepository('localhost\n');
  const dopplerPath = await createFakeDoppler({});
  const check = buildCheck(folder, dopplerPath);
  return findCommitProblems(check);
}

export async function findProblemsWithUnstagedSafeList(): Promise<string[]> {
  const folder = await createStagedRepository({ 'notes.txt': 'Morning\n' });
  const dopplerPath = await createFakeDoppler(SETTINGS);
  const check = buildCheck(folder, dopplerPath);
  const varlockPath = await createFakeProgram('varlock', 'exit 1');
  const varlock = { path: varlockPath, timeoutMilliseconds: 4000 };
  return findCommitProblems({ ...check, varlock });
}

function createSchemaRepository(safeList: string): Promise<string> {
  return createStagedRepository({ '.env.schema': SCHEMA, '.safe-commit-values': safeList });
}
