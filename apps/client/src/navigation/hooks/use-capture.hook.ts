import type { CapturedItem } from '@run-my-day/core/name-capture';
import type { NewTaskValues } from '@run-my-day/core/task-view-picker';
import { router, usePathname } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { useTimedValue } from '../../layout/hooks/use-timed-value.hook';
import { highlightMilliseconds } from '../../layout/layout.domain';
import { isRunPath } from '../../routine-run/run-paths';
import type { StepAdder } from '../../task/step-adder.domain';
import { listPaths, toPageKind } from '../capture-kinds.helpers';
import type { AddedItem, CaptureInput, CaptureKind, SavedKind } from '../capture.domain';

const editorPaths = {
  task: '/tasks/[id]',
  routine: '/routines/[id]',
  block: '/blocks/[id]',
} as const;

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export function useCapture({ isShown, isPhone, isExpired }: CaptureInput) {
  const pathname = usePathname();
  const lastAdded = useRef<AddedItem | null>(null);
  const revealed = useTimedValue<AddedItem>(highlightMilliseconds);
  const latestViewValues = useRef<NewTaskValues | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [chosenKind, setChosenKind] = useState<CaptureKind | null>(null);
  const [viewValues, setViewValues] = useState<NewTaskValues | null>(null);
  const [stepAdder, setStepAdder] = useState<StepAdder | null>(null);
  const [capturedCount, setCapturedCount] = useState(0);
  const refreshLists = useCallback(() => setCapturedCount(count => count + 1), []);
  const open = useCallback(
    (openedKind: CaptureKind | null) => {
      lastAdded.current = null;
      setChosenKind(openedKind ?? toPageKind(pathname));
      setViewValues(pathname === listPaths.task ? latestViewValues.current : null);
      setIsOpen(true);
    },
    [pathname]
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
    revealedItem: revealed.value,
    forgetAdded: () => {
      lastAdded.current = null;
    },
    close: () => {
      setIsOpen(false);
      stepAdder?.onClose();

      if (lastAdded.current !== null && !isRunPath(pathname)) {
        revealed.show(lastAdded.current);
        openList(lastAdded.current.kind, pathname);
      }
    },
    finish: (capturedKind: SavedKind, { id, afterAdd }: CapturedItem) => {
      lastAdded.current = { kind: capturedKind, id };
      setIsOpen(afterAdd === 'stay');
      refreshLists();

      if (afterAdd === 'open') {
        router.push({ pathname: editorPaths[capturedKind], params: { id } });
      }
    },
  };
}

function openList(kind: SavedKind, pathname: string): void {
  const path = listPaths[kind];

  if (pathname !== path) {
    router.dismissTo(path);
  }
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
