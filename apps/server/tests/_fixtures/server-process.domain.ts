export interface ServerAddress {
  port: number;
  baseUrl: string;
}

export interface RunningServer {
  baseUrl: string;
  readOutput: () => string;
}

export interface ServerExit {
  exitCode: number | null;
  output: string;
}
