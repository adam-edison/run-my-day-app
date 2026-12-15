export class ServiceWorkerFake extends EventTarget {
  state = 'installing';
  readonly messages: unknown[] = [];

  postMessage(message: unknown): void {
    this.messages.push(message);
  }

  changeState(state: string): void {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

export class UpdatingRegistrationFake {
  installing: ServiceWorkerFake | null;
  waiting: ServiceWorkerFake | null = null;
  private readonly newWorker: ServiceWorkerFake;
  private readonly installedState: string;

  constructor(newWorker: ServiceWorkerFake, installedState: 'installed' | 'redundant') {
    this.newWorker = newWorker;
    this.installing = newWorker;
    this.installedState = installedState;
  }

  async update(): Promise<void> {
    setTimeout(() => this.finishInstall(), 0);
  }

  private finishInstall(): void {
    this.installing = null;
    this.waiting = this.installedState === 'installed' ? this.newWorker : null;
    this.newWorker.changeState(this.installedState);
  }
}
