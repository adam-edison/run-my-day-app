export function throwStorageRefusal(): never {
  throw new DOMException('The browser blocks site storage', 'SecurityError');
}

export function replaceStorage(replacement: PropertyDescriptor): () => void {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { ...replacement, configurable: true });

  return function restoreStorage() {
    if (original) {
      Object.defineProperty(globalThis, 'localStorage', original);
      return;
    }
    Reflect.deleteProperty(globalThis, 'localStorage');
  };
}
