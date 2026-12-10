import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import RootLayout from '../../../src/app/_layout';
import { authenticationClient } from '../../../src/authentication/authentication.client';
import * as rememberedSignIn from '../../../src/authentication/remembered-sign-in.client';
import type { SessionValidityCheck } from './authentication.domain';

export const routes = {
  _layout: RootLayout,
  index: () => <Text>Home screen</Text>,
  'sign-in': () => <Text>Sign-in screen</Text>,
  'create-account': () => <Text>Create account screen</Text>,
};

export async function openApp(
  validityCheck: SessionValidityCheck,
  isRemembered: boolean
): Promise<void> {
  jest.mocked(authenticationClient.useSession).mockReturnValue(validityCheck as never);
  jest.mocked(rememberedSignIn.isSaved).mockReturnValue(isRemembered);
  await renderRouter(routes, { initialUrl: '/' });
}
