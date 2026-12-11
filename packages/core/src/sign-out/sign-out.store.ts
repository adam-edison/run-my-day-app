import type { AuthenticationInterface } from '../authentication/authentication';
import { createMachineStore } from '../store/machine-store';
import type { SignOutEffects } from './sign-out.domain';
import { createSignOutMachine } from './sign-out.machine';

export function createSignOutStore(
  authentication: AuthenticationInterface,
  effects: SignOutEffects
) {
  const machine = createSignOutMachine(authentication, effects);

  return createMachineStore(machine);
}
