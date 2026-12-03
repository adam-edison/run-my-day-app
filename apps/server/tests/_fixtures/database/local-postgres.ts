import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { findFreeServerAddress } from '../server-child';
import {
  createRoleSettings,
  DATABASE_NAME,
  type DatabaseTestSettings,
  ROLE_INIT_FOLDER,
  type TestPostgres,
} from './database-test-settings';

interface LocalPostgres {
  programFolder: string;
  workFolder: string;
  settings: DatabaseTestSettings;
}

export async function startLocalPostgres(programFolder: string): Promise<TestPostgres> {
  const temporaryFolder = tmpdir();
  const workFolderPrefix = join(temporaryFolder, 'run-my-day-postgres-');
  const workFolder = await mkdtemp(workFolderPrefix);
  const { port } = await findFreeServerAddress();
  const settings = {
    DATABASE_HOST: 'localhost',
    DATABASE_PORT: String(port),
    DATABASE_NAME,
    ...createRoleSettings(),
  };
  const localPostgres = { programFolder, workFolder, settings };

  await createDataFolder(localPostgres);
  startDatabase(localPostgres);
  createDatabase(localPostgres);
  createRoles(localPostgres);

  const stop = (): Promise<void> => stopLocalPostgres(localPostgres);
  return { settings, stop };
}

async function createDataFolder(localPostgres: LocalPostgres): Promise<void> {
  const { workFolder, settings } = localPostgres;
  const passwordFile = join(workFolder, 'owner-password');
  await writeFile(passwordFile, settings.DATABASE_OWNER_PASSWORD);
  runProgram(localPostgres, [
    'initdb',
    `--pgdata=${getDataFolder(localPostgres)}`,
    `--username=${settings.DATABASE_OWNER_USER}`,
    `--pwfile=${passwordFile}`,
    '--auth=scram-sha-256',
    '--encoding=UTF8',
    '--no-locale',
  ]);
}

function startDatabase(localPostgres: LocalPostgres): void {
  const { workFolder, settings } = localPostgres;
  const logFile = join(workFolder, 'postgres.log');
  const serverOptions = `-c port=${settings.DATABASE_PORT} -c unix_socket_directories=''`;
  runProgram(localPostgres, [
    'pg_ctl',
    'start',
    '--wait',
    `--pgdata=${getDataFolder(localPostgres)}`,
    `--log=${logFile}`,
    `--options=${serverOptions}`,
  ]);
}

function createDatabase(localPostgres: LocalPostgres): void {
  runProgram(localPostgres, ['createdb', '--maintenance-db=postgres', DATABASE_NAME]);
}

function createRoles(localPostgres: LocalPostgres): void {
  const roleFile = join(ROLE_INIT_FOLDER, '01-create-roles.sql');
  runProgram(localPostgres, ['psql', `--dbname=${DATABASE_NAME}`, `--file=${roleFile}`]);
}

async function stopLocalPostgres(localPostgres: LocalPostgres): Promise<void> {
  runProgram(localPostgres, [
    'pg_ctl',
    'stop',
    '--wait',
    '--mode=fast',
    `--pgdata=${getDataFolder(localPostgres)}`,
  ]);
  await rm(localPostgres.workFolder, { recursive: true });
}

function runProgram(
  { programFolder, settings }: LocalPostgres,
  program: [string, ...string[]]
): void {
  const [programName, ...programArgs] = program;
  const programPath = join(programFolder, programName);
  const env = {
    ...process.env,
    ...settings,
    LC_ALL: 'C',
    PGHOST: settings.DATABASE_HOST,
    PGPORT: settings.DATABASE_PORT,
    PGUSER: settings.DATABASE_OWNER_USER,
    PGPASSWORD: settings.DATABASE_OWNER_PASSWORD,
    POSTGRES_DB: settings.DATABASE_NAME,
  };
  execFileSync(programPath, programArgs, { env, stdio: ['ignore', 'ignore', 'inherit'] });
}

function getDataFolder({ workFolder }: LocalPostgres): string {
  return join(workFolder, 'data');
}
