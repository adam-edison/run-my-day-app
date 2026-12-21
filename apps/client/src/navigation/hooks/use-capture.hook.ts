import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export function useCapture(isShown: boolean, isPhone: boolean, isExpired: boolean) {
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const [capturedCount, setCapturedCount] = useState(0);
  const finish = useCallback(() => {
    setIsOpen(false);
    setCapturedCount(count => count + 1);
  }, []);
  useCaptureKey(isShown && !isPhone && !isOpen, open);

  if (!isShown && isOpen && !isExpired) {
    setIsOpen(false);
  }

  return { isOpen: isShown && isOpen, open, close, finish, capturedCount };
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
  const isPlainC = (event.key === 'c' || event.key === 'C') && !hasModifier && !event.repeat;
  return isPlainC && !event.defaultPrevented && !isTyping(event.target) && !isModalOpen();
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return EDITABLE_TAGS.has(target.tagName) || target.isContentEditable;
}

function isModalOpen(): boolean {
  return globalThis.document.querySelector('[aria-modal="true"]') !== null;
}
