export function throwStorageRefusal(): never {
  throw new DOMException('The browser blocks site storage', 'SecurityError');
}
