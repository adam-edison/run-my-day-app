import type { AuthorizationPageInterface } from '../../../src/calendar/calendar.domain';

export class AuthorizationPageFake implements AuthorizationPageInterface {
  readonly openedAddresses: string[] = [];

  openAuthorizationPage(address: string): void {
    this.openedAddresses.push(address);
  }
}
