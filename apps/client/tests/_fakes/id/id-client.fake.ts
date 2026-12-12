import type { IdClientInterface } from '../../../src/id/id.domain';

export class IdClientFake implements IdClientInterface {
  private readonly ids: string[];
  private createdCount = 0;

  constructor(ids: string[] = []) {
    this.ids = [...ids];
  }

  createId(): string {
    this.createdCount += 1;
    const suffix = this.createdCount.toString(16).padStart(12, '0');
    return this.ids.shift() ?? `00000000-0000-4000-8000-${suffix}`;
  }
}
