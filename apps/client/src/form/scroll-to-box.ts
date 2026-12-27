export function scrollToBox(box: DOMRect, parent: HTMLElement | null): void {
  const scroller = findScroller(parent);

  if (scroller === null) {
    return;
  }

  const view = scroller.getBoundingClientRect();
  const padding = Number.parseFloat(getComputedStyle(scroller).scrollPaddingBottom) || 0;
  const viewBottom = view.bottom - padding;

  if (box.top < view.top || box.bottom > viewBottom) {
    const distance = (box.top + box.bottom) / 2 - (view.top + viewBottom) / 2;
    scroller.scrollBy({ top: distance });
  }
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
