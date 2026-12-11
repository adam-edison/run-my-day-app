import type { SignInEffects } from '@run-my-day/core/authentication';
import type { SignOutEffects } from '@run-my-day/core/sign-out';
import { router } from 'expo-router';

import type { RememberedSignInInterface, SignInReloadInterface } from '../authentication.domain';

export class AuthenticationEffectsClient implements SignInEffects, SignOutEffects {
  private readonly rememberedSignIn: RememberedSignInInterface;
  private readonly signInReload: SignInReloadInterface;

  constructor(rememberedSignIn: RememberedSignInInterface, signInReload: SignInReloadInterface) {
    this.rememberedSignIn = rememberedSignIn;
    this.signInReload = signInReload;
  }

  afterSignIn(): void {
    this.rememberedSignIn.save();
    router.replace('/');
  }

  afterSignOut(): void {
    this.rememberedSignIn.remove();
    this.signInReload.reloadSignIn();
  }
}
