import { RememberedSignInClient } from '../../src/authentication/remembered-sign-in.client.web';
import { throwStorageRefusal } from '../_fixtures/authentication/storage-refusal';

const rememberedSignIn = new RememberedSignInClient();

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    get: throwStorageRefusal,
    configurable: true,
  });
});

describe('when the browser blocks storage', () => {
  it('reports no remembered sign-in', () => {
    const isRemembered = rememberedSignIn.isSaved();
    expect(isRemembered).toBe(false);
  });

  it('skips saving the remembered sign-in', () => {
    expect(rememberedSignIn.save).not.toThrow();
  });

  it('skips removing the remembered sign-in', () => {
    expect(rememberedSignIn.remove).not.toThrow();
  });
});
