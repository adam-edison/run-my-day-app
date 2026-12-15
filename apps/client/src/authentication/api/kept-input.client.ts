import type { KeptInputInterface } from '../authentication.domain';

export class KeptInputClient implements KeptInputInterface {
  private readonly values = new Map<string, unknown>();

  keep(key: string, value: unknown): void {
    this.values.set(key, value);
  }

  read(key: string): unknown {
    return this.values.get(key);
  }

  remove(key: string): void {
    this.values.delete(key);
  }

  clear(): void {
    this.values.clear();
  }
}
