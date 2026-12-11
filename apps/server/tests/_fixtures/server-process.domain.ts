export interface ServerAddress {
  port: number;
  baseUrl: string;
}

export interface ServerExit {
  exitCode: number | null;
  output: string;
}
