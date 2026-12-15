import type { AppUpdateInterface } from '../../../src/app-update/app-update.domain';

export class AppUpdateFake implements AppUpdateInterface {
  readonly reloads: string[] = [];
  private readonly hasWaitingUpdate: boolean;
  private readonly reloadFailure: Error | null;

  constructor({ hasWaitingUpdate = false, reloadFailure = null as Error | null } = {}) {
    this.hasWaitingUpdate = hasWaitingUpdate;
    this.reloadFailure = reloadFailure;
  }

  start(): void {}

  isUpdateWaiting(): boolean {
    return this.hasWaitingUpdate;
  }

  subscribe(): () => void {
    return () => undefined;
  }

  async reloadIntoNewBuild(): Promise<void> {
    this.reloads.push('new build');
  }

  async reloadIntoSupportedBuild(): Promise<void> {
    this.reloads.push('supported build');
    if (this.reloadFailure !== null) {
      throw this.reloadFailure;
    }
  }
}
