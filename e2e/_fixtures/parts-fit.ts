import type { Locator, Page } from '@playwright/test';

import { isPageInsideScreenWidth } from './boxes';
import { expect } from './test-with-server';

import type { PartsFit, ShownPart } from './parts-fit.domain';

const minPressHeight = 39;

export const fitting: PartsFit = { overlaps: [], outside: [], cut: [], shortRows: [] };

export async function readPartsFit(container: Locator): Promise<PartsFit> {
  const width = container.page().viewportSize()?.width ?? 0;
  const parts = (await container.evaluate(collectParts)).filter(isShown);
  const texts = parts.filter(part => part.isText);

  return {
    overlaps: texts.flatMap((part, index) =>
      texts
        .slice(index + 1)
        .filter(other => !other.path.startsWith(`${part.path}/`) && isOverlapping(part, other))
        .map(other => `${part.name} / ${other.name}`)
    ),
    outside: texts.filter(part => part.left < -1 || part.right > width + 1).map(part => part.name),
    cut: texts.filter(part => part.isCut).map(part => part.name),
    shortRows: parts
      .filter(
        part => part.isRow && part.right - part.left > 300 && part.fullHeight < minPressHeight
      )
      .map(part => part.name),
  };
}

export async function expectFit(page: Page, container: Locator): Promise<void> {
  await expect.poll(() => readPartsFit(container)).toEqual(fitting);
  expect(await isPageInsideScreenWidth(page)).toBe(true);
}

function isShown(part: ShownPart): boolean {
  return part.bottom - part.top > 1 && part.right - part.left > 1;
}

function isOverlapping(first: ShownPart, second: ShownPart): boolean {
  return (
    first.isSticky === second.isSticky &&
    Math.min(first.right, second.right) - Math.max(first.left, second.left) > 1 &&
    Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) > 1
  );
}

function collectParts(root: Element): ShownPart[] {
  const all = [...root.querySelectorAll<HTMLElement>('*')];
  const screen = document.documentElement;
  const scrollers = all.filter(element => getComputedStyle(element).overflowY !== 'visible');
  const shown = all.filter(
    element =>
      element.closest('[aria-hidden="true"]') === null &&
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  );

  return shown.map(element => {
    const box = element.getBoundingClientRect();
    const around = scrollers.filter(frame => frame !== element && frame.contains(element));
    const frames = [screen, ...around].map(frame => frame.getBoundingClientRect());
    const ownText = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE);
    const isShortened = getComputedStyle(element).textOverflow === 'ellipsis';
    return {
      name: element.ariaLabel ?? element.textContent ?? '',
      path: all
        .filter(other => other.contains(element))
        .map(other => all.indexOf(other))
        .join('/'),
      isText: element.matches('input, textarea') || ownText.some(node => node.textContent !== ''),
      isRow: element.matches('[role="button"], [role="switch"], [role="menuitem"]'),
      isCut:
        !isShortened && !element.matches('input') && element.scrollWidth > element.clientWidth + 1,
      isSticky: all.some(
        other => other.contains(element) && getComputedStyle(other).position === 'sticky'
      ),
      fullHeight: box.height,
      left: box.left,
      right: box.right,
      top: Math.max(box.top, ...frames.map(frame => frame.top)),
      bottom: Math.min(box.bottom, ...frames.map(frame => frame.bottom)),
    };
  });
}
