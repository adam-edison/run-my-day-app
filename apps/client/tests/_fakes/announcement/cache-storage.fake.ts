const ORIGIN = 'https://run-my-day.test';

export class CacheStorageFake {
  readonly files = new Map<string, Response>();

  async open(): Promise<this> {
    return this;
  }

  async keys(): Promise<Request[]> {
    return [...this.files.keys()].map(address => new Request(address));
  }

  async match(
    request: string | Request,
    { ignoreSearch = false }: CacheQueryOptions = {}
  ): Promise<Response | undefined> {
    const address = toAddress(request);
    const found = [...this.files].find(([saved]) =>
      ignoreSearch ? withoutSearch(saved) === withoutSearch(address) : saved === address
    );
    return found?.[1].clone();
  }

  async put(address: string, response: Response): Promise<void> {
    this.files.set(toAddress(address), response);
  }

  async delete(request: string | Request): Promise<boolean> {
    return this.files.delete(toAddress(request));
  }
}

function withoutSearch(address: string): string {
  return address.split('?')[0] ?? address;
}

function toAddress(request: string | Request): string {
  return typeof request === 'string' ? new URL(request, ORIGIN).href : request.url;
}
