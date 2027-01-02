import type { PageSlide } from './step-drop.domain';

export function toNextSlide(
  { target, slide }: PageSlide,
  scrollOffset: number,
  distance: number
): PageSlide {
  'worklet';
  const from = slide === 0 ? scrollOffset : target;
  return { target: from + distance, slide: slide - distance };
}
