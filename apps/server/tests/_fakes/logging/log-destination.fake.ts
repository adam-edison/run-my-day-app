import type { LogDestination } from '../../../src/logging/logging.domain';

export class LogDestinationFake implements LogDestination {
  readonly lines: string[] = [];

  write(line: string): void {
    this.lines.push(line);
  }
}
