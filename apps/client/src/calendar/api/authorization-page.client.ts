import { openURL } from 'expo-linking';

import type { AuthorizationPageInterface } from '../calendar.domain';

export class AuthorizationPageClient implements AuthorizationPageInterface {
  openAuthorizationPage(address: string): void {
    void openURL(address);
  }
}
