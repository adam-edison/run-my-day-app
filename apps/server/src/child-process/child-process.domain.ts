export interface ChildProcessCommand {
  command: string;
  commandArgs: string[];
  env?: Record<string, string>;
  input?: string;
  timeoutMilliseconds?: number;
}

export interface ChildProcessClientInterface {
  run(command: ChildProcessCommand): string;
}
