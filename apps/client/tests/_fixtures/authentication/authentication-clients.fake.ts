import type { AuthenticationInterface } from '@run-my-day/core/authentication';
import type { MusicStoreInterface } from '@run-my-day/core/music-player';

import { AuthenticationEffectsClient } from '../../../src/authentication/api/authentication-effects.client';
import { KeptInputClient } from '../../../src/authentication/api/kept-input.client';
import { RememberedSessionStateClient } from '../../../src/authentication/api/remembered-session-state.client';
import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { AreaMemoryFake } from '../../_fakes/navigation/area-memory.fake';
import { MusicStoreFake } from '../../_fakes/music-player/music-store.fake';
import { PasswordStrengthFake } from '../../_fakes/authentication/password-strength.fake';
import { RememberedSignInFake } from '../../_fakes/authentication/remembered-sign-in.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { SignInReloadFake } from '../../_fakes/authentication/sign-in-reload.fake';
import type {
  PasswordStrengthInterface,
  RememberedSignInInterface,
  SessionStateInterface,
  SignInReloadInterface,
} from '../../../src/authentication/authentication.domain';
import type { AreaMemoryInterface } from '../../../src/navigation/area-memory.domain';

interface AuthenticationClientFakes {
  authentication?: AuthenticationInterface;
  session?: SessionStateInterface;
  rememberedSignIn?: RememberedSignInInterface;
  signInReload?: SignInReloadInterface;
  passwordStrength?: PasswordStrengthInterface;
  musicStore?: MusicStoreInterface;
  areaMemory?: AreaMemoryInterface;
}

export function createAuthenticationClientsFake({
  authentication = new AuthenticationFake(),
  session = new SessionFake('unconfirmed'),
  rememberedSignIn = new RememberedSignInFake(),
  signInReload = new SignInReloadFake(),
  passwordStrength = new PasswordStrengthFake(),
  musicStore = new MusicStoreFake(),
  areaMemory = new AreaMemoryFake(),
}: AuthenticationClientFakes) {
  const keptInput = new KeptInputClient();
  const sessionState = new RememberedSessionStateClient(session, rememberedSignIn, keptInput);
  const authenticationEffects = new AuthenticationEffectsClient({
    rememberedSignIn,
    signInReload,
    keptInput,
    musicStore,
    areaMemory,
  });
  return {
    keptInput,
    areaMemory,
    authentication,
    authenticationEffects,
    sessionState,
    rememberedSignIn,
    passwordStrength,
  };
}
