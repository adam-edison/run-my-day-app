export function scrollToBox(box: DOMRect, parent: HTMLElement | null): void {
  const scroller = findScroller(parent);

  if (scroller !== null && !isBoxInView(box, parent)) {
    const { top, bottom } = readVisibleRange(scroller);
    const distance = (box.top + box.bottom) / 2 - (top + bottom) / 2;
    scroller.scrollBy({ top: distance });
  }
}

export function isBoxInView(box: DOMRect, parent: HTMLElement | null): boolean {
  const scroller = findScroller(parent);

  if (scroller === null) {
    return true;
  }

  const { top, bottom } = readVisibleRange(scroller);
  return box.top >= top && box.bottom <= bottom;
}

function readVisibleRange(scroller: HTMLElement) {
  const view = scroller.getBoundingClientRect();
  const padding = Number.parseFloat(getComputedStyle(scroller).scrollPaddingBottom) || 0;
  return { top: view.top, bottom: view.bottom - padding };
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
