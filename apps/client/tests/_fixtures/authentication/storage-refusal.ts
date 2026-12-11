export function throwStorageRefusal(): never {
  throw new DOMException('The browser blocks site storage', 'SecurityError');
}

export function withStorage(replacement: PropertyDescriptor, checkStorage: () => void): void {
  const restore = replaceStorage(replacement);
  checkAndRestoreStorage(checkStorage, restore);
}

function checkAndRestoreStorage(checkStorage: () => void, restore: () => void): void {
  try {
    checkStorage();
  } finally {
    restore();
  }
}

function replaceStorage(replacement: PropertyDescriptor): () => void {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { ...replacement, configurable: true });
  return restoreStorage.bind(undefined, original);
}

function restoreStorage(original: PropertyDescriptor | undefined): void {
  if (original) {
    Object.defineProperty(globalThis, 'localStorage', original);
    return;
  }

  Reflect.deleteProperty(globalThis, 'localStorage');
}
