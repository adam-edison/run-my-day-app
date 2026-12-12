import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export function useCapture(isShown: boolean, isPhone: boolean) {
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  useCaptureKey(isShown && !isPhone && !isOpen, open);

  return { isOpen: isShown && isOpen, open, close };
}

function useCaptureKey(isActive: boolean, onCapture: () => void): void {
  useEffect(() => {
    const target = isActive && Platform.OS === 'web' ? globalThis.document : null;
    const captureOnKey = toCaptureListener(onCapture);
    target?.addEventListener('keydown', captureOnKey);

    return () => target?.removeEventListener('keydown', captureOnKey);
  }, [isActive, onCapture]);
}

function toCaptureListener(onCapture: () => void): (event: KeyboardEvent) => void {
  return event => {
    if (isCaptureKey(event)) {
      event.preventDefault();
      onCapture();
    }
  };
}

function isCaptureKey(event: KeyboardEvent): boolean {
  const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
  const isPlainC = event.key.toLowerCase() === 'c' && !hasModifier && !event.repeat;
  return isPlainC && !event.defaultPrevented && !isTyping(event.target);
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return EDITABLE_TAGS.has(target.tagName) || target.isContentEditable;
}
