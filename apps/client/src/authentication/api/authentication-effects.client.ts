import type { SignInEffects } from '@run-my-day/core/authentication';
import type { SignOutEffects } from '@run-my-day/core/sign-out';
import { router } from 'expo-router';

import {
  type KeptInputInterface,
  type RememberedSignInInterface,
  RETURN_ADDRESS_KEY,
  type SignInReloadInterface,
} from '../authentication.domain';

export class AuthenticationEffectsClient implements SignInEffects, SignOutEffects {
  private readonly rememberedSignIn: RememberedSignInInterface;
  private readonly signInReload: SignInReloadInterface;
  private readonly keptInput: KeptInputInterface;

  constructor(
    rememberedSignIn: RememberedSignInInterface,
    signInReload: SignInReloadInterface,
    keptInput: KeptInputInterface
  ) {
    this.rememberedSignIn = rememberedSignIn;
    this.signInReload = signInReload;
    this.keptInput = keptInput;
  }

  afterSignIn(): void {
    this.rememberedSignIn.save();

    if (this.keptInput.read(RETURN_ADDRESS_KEY) === undefined) {
      router.replace('/');
    }
  }

  afterSignOut(): void {
    this.rememberedSignIn.remove();
    this.keptInput.clear();
    this.signInReload.reloadSignIn();
  }
}
