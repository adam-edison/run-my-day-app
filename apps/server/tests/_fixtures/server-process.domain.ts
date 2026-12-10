import type { ChildProcess } from 'node:child_process';

export interface ServerAddress {
  port: number;
  baseUrl: string;
}

export interface ServerProcess {
  child: ChildProcess;
  baseUrl: string;
}

export interface ServerExit {
  exitCode: number | null;
  output: string;
}
