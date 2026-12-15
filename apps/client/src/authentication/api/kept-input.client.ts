import type { KeptInputInterface } from '../authentication.domain';

export class KeptInputClient implements KeptInputInterface {
  private readonly values = new Map<string, unknown>();

  keep(key: string, value: unknown): void {
    this.values.set(key, value);
  }

  take(key: string): unknown {
    const value = this.values.get(key);
    this.values.delete(key);
    return value;
  }

  clear(): void {
    this.values.clear();
  }
}
