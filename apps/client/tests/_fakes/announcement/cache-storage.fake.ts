const ORIGIN = 'https://run-my-day.test';

export class CacheStorageFake {
  readonly files = new Map<string, Response>();

  async open(): Promise<this> {
    return this;
  }

  async keys(): Promise<Request[]> {
    return [...this.files.keys()].map(address => new Request(address));
  }

  async match(request: string | Request): Promise<Response | undefined> {
    return this.files.get(toAddress(request))?.clone();
  }

  async put(address: string, response: Response): Promise<void> {
    this.files.set(toAddress(address), response);
  }

  async delete(request: string | Request): Promise<boolean> {
    return this.files.delete(toAddress(request));
  }
}

function toAddress(request: string | Request): string {
  return typeof request === 'string' ? new URL(request, ORIGIN).href : request.url;
}
