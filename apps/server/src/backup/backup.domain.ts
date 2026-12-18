const BACKUP_NAME_PATTERN =
  /^run-my-day-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2}\.\d{3})Z-[a-f0-9-]{36}\.(?:dump|tar)\.age$/;
const HOURLY_LIMIT = 24;
const DAILY_LIMIT = 7;
const WEEKLY_LIMIT = 4;
const DAYS_PER_WEEK = 7;
const MILLISECONDS_PER_DAY = 86_400_000;
const FIRST_MONDAY_OFFSET_DAYS = 3;
export const BACKUP_OVERDUE_HOURS = 2;
const OLDEST_BACKUP_MILLISECONDS = BACKUP_OVERDUE_HOURS * 60 * 60 * 1000;

export interface Backup {
  name: string;
  createdAt: Date;
}

export interface BackupServiceInterface {
  createCheckedBackup(): Promise<Backup>;
  deleteExpiredBackups(): Promise<void>;
}

export interface BackupStatus {
  backedUpAt?: Date;
}

export interface BackupStatusRepositoryInterface {
  upsertBackupTime(backedUpAt: Date): Promise<void>;
  readBackupStatus(): Promise<BackupStatus>;
}

export interface BackupFolderClientInterface {
  createFolder(folder: string): Promise<void>;
  createBackupName(createdAt: Date): string;
  createPrivateFolder(namePrefix: string): Promise<string>;
  deleteFolder(folder: string): Promise<void>;
  listBackups(folder: string): Promise<Backup[]>;
  deleteBackups(folder: string, backups: Backup[]): Promise<void>;
  checkNotEmpty(path: string): Promise<void>;
  moveFile(fromPath: string, toPath: string): Promise<void>;
  deleteFileIfPresent(path: string): Promise<void>;
  joinPath(folder: string, name: string): string;
  writeFile(path: string, bytes: Uint8Array): Promise<void>;
  readFile(path: string): Promise<Uint8Array>;
  listFiles(folder: string): Promise<string[]>;
}

export const DUMP_FILE_NAME = 'database.dump';
export const IMAGES_FOLDER_NAME = 'images';

export interface ArchiveCreation {
  folder: string;
  names: string[];
  archivePath: string;
}

export interface ArchiveExtraction {
  archivePath: string;
  folder: string;
}

export interface ArchiveClientInterface {
  createArchive(creation: ArchiveCreation): void;
  extractArchive(extraction: ArchiveExtraction): void;
}

export interface AgeClientInterface {
  encrypt(encryption: Encryption): void;
  decrypt(decryption: Decryption): void;
}

export interface PostgresDumpClientInterface {
  writeDump(dumpPath: string): void;
  checkDump(dumpPath: string): void;
}

export interface PostgresRestoreClientInterface {
  writeRestoreScript(dumpPath: string, scriptPath: string): void;
  replaceDatabase(scriptPath: string): void;
}

export interface Encryption {
  publicKey: string;
  inputPath: string;
  outputPath: string;
}

export interface Decryption {
  privateKey: string;
  encryptedPath: string;
  outputPath: string;
}

export interface Restore {
  backupName: string;
  privateKey: string;
}

interface Period {
  backups: Backup[];
  limit: number;
  toPeriod: (backup: Backup) => number;
}

export function toBackupName(createdAt: Date, id: string): string {
  const fileSafeTime = createdAt.toISOString().replaceAll(':', '-');
  return `run-my-day-${fileSafeTime}-${id}.tar.age`;
}

export function isArchiveBackupName(name: string): boolean {
  return name.endsWith('.tar.age');
}

export function isBackupName(name: string): boolean {
  return BACKUP_NAME_PATTERN.test(name);
}

export function listBackups(fileNames: string[]): Backup[] {
  const backups = fileNames.flatMap(toBackups);
  return backups.sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime());
}

export function listExpiredBackups(backups: Backup[]): Backup[] {
  const hourly = backups.slice(0, HOURLY_LIMIT);
  const daily = listNewestOfEachPeriod({ backups, limit: DAILY_LIMIT, toPeriod: toDay });
  const weekly = listNewestOfEachPeriod({ backups, limit: WEEKLY_LIMIT, toPeriod: toWeek });

  const stored = new Set([...hourly, ...daily, ...weekly]);
  return backups.filter(backup => !stored.has(backup));
}

export function isBackupOverdue(backedUpAt: Date, now: Date): boolean {
  const age = now.getTime() - backedUpAt.getTime();
  return age > OLDEST_BACKUP_MILLISECONDS;
}

function toBackups(name: string): Backup[] {
  const match = BACKUP_NAME_PATTERN.exec(name);

  if (match === null) {
    return [];
  }

  const [, date, hours, minutes, seconds] = match;
  const createdAt = new Date(`${date}T${hours}:${minutes}:${seconds}Z`);
  return [{ name, createdAt }];
}

function listNewestOfEachPeriod({ backups, limit, toPeriod }: Period): Backup[] {
  const newestByPeriod = new Map<number, Backup>();

  backups.forEach(backup => {
    const period = toPeriod(backup);
    const newest = newestByPeriod.get(period) ?? backup;
    newestByPeriod.set(period, newest);
  });

  const newestBackups = [...newestByPeriod.values()];
  return newestBackups.slice(0, limit);
}

function toDay({ createdAt }: Backup): number {
  return Math.floor(createdAt.getTime() / MILLISECONDS_PER_DAY);
}

function toWeek(backup: Backup): number {
  return Math.floor((toDay(backup) + FIRST_MONDAY_OFFSET_DAYS) / DAYS_PER_WEEK);
}
