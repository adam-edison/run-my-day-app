import * as rememberedSignIn from '../../src/authentication/remembered-sign-in.web';

function throwStorageRefusal(): never {
  throw new DOMException('The browser blocks site storage', 'SecurityError');
}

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
