import type { ClockClientInterface } from '../clock.domain';

export class ClockClient implements ClockClientInterface {
  now(): Date {
    return new Date();
  }
}
