import type { AppUpdateInterface } from '../app-update.domain';

export class AppUpdateClient implements AppUpdateInterface {
  start(): void {}

  isUpdateWaiting(): boolean {
    return false;
  }

  subscribe(): () => void {
    return () => undefined;
  }

  async reloadIntoNewBuild(): Promise<void> {}

  async reloadIntoSupportedBuild(): Promise<void> {}
}
