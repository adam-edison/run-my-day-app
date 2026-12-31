import type { CapturedItem } from '@run-my-day/core/name-capture';
import type { NewTaskValues } from '@run-my-day/core/task-view-picker';
import { router, usePathname } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import type { StepAdder } from '../../task/step-adder.domain';
import type { CaptureKind } from '../capture.domain';

const editorPaths = {
  task: '/tasks/[id]',
  routine: '/routines/[id]',
  block: '/blocks/[id]',
} as const;

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export function useCapture(isShown: boolean, isPhone: boolean, isExpired: boolean) {
  const isOnTasks = usePathname() === '/tasks';
  const latestViewValues = useRef<NewTaskValues | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [chosenKind, setChosenKind] = useState<CaptureKind | null>(null);
  const [viewValues, setViewValues] = useState<NewTaskValues | null>(null);
  const [stepAdder, setStepAdder] = useState<StepAdder | null>(null);
  const [capturedCount, setCapturedCount] = useState(0);
  const refreshLists = useCallback(() => setCapturedCount(count => count + 1), []);
  const open = useCallback(
    (openedKind: CaptureKind | null) => {
      setChosenKind(openedKind);
      setViewValues(isOnTasks ? latestViewValues.current : null);
      setIsOpen(true);
    },
    [isOnTasks]
  );
  const openForFirstKind = useCallback(() => open(null), [open]);
  const shareViewValues = useCallback((values: NewTaskValues | null) => {
    latestViewValues.current = values;
  }, []);
  useCaptureKey(isShown && !isPhone && !isOpen, openForFirstKind);

  if (!isShown && isOpen && !isExpired) {
    setIsOpen(false);
  }

  return {
    isOpen: isShown && isOpen,
    chosenKind,
    viewValues,
    stepAdder,
    capturedCount,
    open,
    chooseKind: setChosenKind,
    shareViewValues,
    shareStepAdder: setStepAdder,
    refreshLists,
    close: () => {
      setIsOpen(false);
      stepAdder?.onClose();
    },
    finish: (capturedKind: keyof typeof editorPaths, { id, afterAdd }: CapturedItem) => {
      setIsOpen(afterAdd === 'stay');
      refreshLists();

      if (afterAdd === 'open') {
        router.push({ pathname: editorPaths[capturedKind], params: { id } });
      }
    },
  };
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
