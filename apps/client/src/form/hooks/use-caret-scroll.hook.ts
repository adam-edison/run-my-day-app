import { type RefObject, useEffect } from 'react';
import { Platform, type TextInputInstance } from 'react-native';

const copiedStyles = [
  'boxSizing',
  'width',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderStyle',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'letterSpacing',
  'textIndent',
  'tabSize',
] as const;

export function useCaretScroll(
  inputRef: RefObject<TextInputInstance | null>,
  caret: number | null
) {
  useEffect(() => {
    const input: unknown = inputRef.current;
    const isShownInBrowser = Platform.OS === 'web';

    if (caret !== null && isShownInBrowser && input instanceof HTMLTextAreaElement) {
      scrollToCaret(input, caret);
    }
  }, [inputRef, caret]);
}

function scrollToCaret(input: HTMLTextAreaElement, caret: number): void {
  const mirror = document.createElement('div');
  const marker = document.createElement('span');
  const computed = getComputedStyle(input);

  for (const name of copiedStyles) {
    mirror.style[name] = computed[name];
  }
  Object.assign(mirror.style, {
    position: 'absolute',
    top: `${input.offsetTop}px`,
    left: `${input.offsetLeft}px`,
    visibility: 'hidden',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'break-word',
    pointerEvents: 'none',
  });
  mirror.textContent = input.value.slice(0, caret);
  marker.textContent = '\u200b';
  mirror.append(marker);
  input.after(mirror);
  if (!isInView(marker, input)) {
    marker.scrollIntoView({ block: 'center' });
  }
  mirror.remove();
}

function isInView(marker: HTMLElement, input: HTMLTextAreaElement): boolean {
  const scroller = findScroller(input.parentElement);

  if (scroller === null) {
    return true;
  }

  const box = marker.getBoundingClientRect();
  const view = scroller.getBoundingClientRect();
  const padding = Number.parseFloat(getComputedStyle(scroller).scrollPaddingBottom) || 0;
  return box.top >= view.top && box.bottom <= view.bottom - padding;
}

function findScroller(element: HTMLElement | null): HTMLElement | null {
  if (element === null) {
    return null;
  }

  const { overflowY } = getComputedStyle(element);
  return overflowY === 'auto' || overflowY === 'scroll'
    ? element
    : findScroller(element.parentElement);
}
