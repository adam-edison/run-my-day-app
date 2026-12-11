import type { AuthenticationInterface } from '../authentication/authentication';
import { createMachineStore } from '../store/machine-store';
import type { SignInEffects } from '../sign-in/sign-in';
import { createCreateAccountMachine } from './create-account.machine';

export function createCreateAccountStore(
  authentication: AuthenticationInterface,
  effects: SignInEffects
) {
  const machine = createCreateAccountMachine(authentication, effects);

  return createMachineStore(machine);
}
