import type { DestinationStream } from 'pino';

export class LogDestinationFake implements DestinationStream {
  readonly lines: string[] = [];

  write(line: string): void {
    this.lines.push(line);
  }
}
