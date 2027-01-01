import type { MusicStoreInterface } from '@run-my-day/core/music-player';
import type { SignInEffects } from '@run-my-day/core/authentication';
import type { SignOutEffects } from '@run-my-day/core/sign-out';
import { router } from 'expo-router';

import type { AreaMemoryInterface } from '../../navigation/area-memory.domain';
import {
  type AuthenticationEffectsInput,
  type KeptInputInterface,
  type RememberedSignInInterface,
  RETURN_ADDRESS_KEY,
  type SignInReloadInterface,
} from '../authentication.domain';

export class AuthenticationEffectsClient implements SignInEffects, SignOutEffects {
  private readonly rememberedSignIn: RememberedSignInInterface;
  private readonly signInReload: SignInReloadInterface;
  private readonly keptInput: KeptInputInterface;
  private readonly musicStore: MusicStoreInterface;
  private readonly areaMemory: AreaMemoryInterface;

  constructor(input: AuthenticationEffectsInput) {
    this.rememberedSignIn = input.rememberedSignIn;
    this.signInReload = input.signInReload;
    this.keptInput = input.keptInput;
    this.musicStore = input.musicStore;
    this.areaMemory = input.areaMemory;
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
    this.areaMemory.forget();
    void this.forgetMusic();
    this.signInReload.reloadSignIn();
  }

  private async forgetMusic(): Promise<void> {
    try {
      await this.musicStore.clearMusic();
    } catch {
      return;
    }
  }
}
