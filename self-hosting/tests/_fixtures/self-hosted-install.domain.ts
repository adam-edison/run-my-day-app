export interface CommandResult {
  exitCode: number | null;
  output: string;
}

export interface SelfHostedInstall {
  folder: string;
  backupFolder: string;
  baseUrl: string;
  publicKey: string;
  privateKey: string;
  env: NodeJS.ProcessEnv;
}

export interface Command {
  command: string;
  commandArgs: string[];
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  input?: string;
}

export interface ProgramInput {
  folder: string;
  name: string;
  script: string;
}

export interface ScriptInput {
  install: SelfHostedInstall;
  scriptName: string;
  answers: string[];
}

export interface BackupKey {
  publicKey: string;
  privateKey: string;
}

export interface SettingsFileInput {
  folder: string;
  settings: Record<string, string>;
}

export interface SettingChange {
  folder: string;
  name: string;
  value: string;
}

export interface ServiceState {
  state: string;
  health: string;
  image: string;
}

export interface ServerAccess {
  ownerAndBackupSettings: string[];
  configuredVolumes: unknown;
  hasBackupFolder: boolean;
}

export interface AuthRequest {
  install: SelfHostedInstall;
  path: string;
  content: Record<string, string>;
}

export interface ImageRequest {
  install: SelfHostedInstall;
  path: string;
  headers: Record<string, string>;
  body: string | FormData;
}

export interface RestoredAccess {
  signInStatuses: number[];
  isImageServed: boolean;
}
