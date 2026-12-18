import type { AuthorizationPageInterface } from '../calendar.domain';

export class AuthorizationPageClient implements AuthorizationPageInterface {
  openAuthorizationPage(address: string): void {
    window.location.assign(address);
  }
}
