import {
  hasSignedInMark,
  removeSignedInMark,
  saveSignedInMark,
} from '../../src/authentication/signed-in-mark.web';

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
  it('reports no signed-in mark', () => {
    const hasMark = hasSignedInMark();
    expect(hasMark).toBe(false);
  });

  it('skips saving the mark', () => {
    expect(saveSignedInMark).not.toThrow();
  });

  it('skips removing the mark', () => {
    expect(removeSignedInMark).not.toThrow();
  });
});
