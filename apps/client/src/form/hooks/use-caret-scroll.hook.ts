import { type RefObject, useEffect } from 'react';
import { Platform, type TextInputInstance } from 'react-native';

import { isBoxInView } from '../scroll-to-box';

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
  const box = marker.getBoundingClientRect();
  if (!isBoxInView(box, input.parentElement)) {
    marker.scrollIntoView({ block: 'center' });
  }
  mirror.remove();
}
