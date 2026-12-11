import type { AuthenticationInterface } from '../authentication/authentication';
import { createMachineStore } from '../store/machine-store';
import type { SignInEffects } from './sign-in.domain';
import { createSignInMachine } from './sign-in.machine';

export function createSignInStore(authentication: AuthenticationInterface, effects: SignInEffects) {
  const machine = createSignInMachine(authentication, effects);

  return createMachineStore(machine);
}
