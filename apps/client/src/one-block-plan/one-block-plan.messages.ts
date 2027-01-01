import { toOverText } from '@run-my-day/core/block-screen';
import type { OneBlockRow, OneBlockSection, OneBlockSpan } from '@run-my-day/core/plan-view';

import type { SegmentChoice } from '../form/segment.domain';

export const ONE_BLOCK_SPAN_CHOICES: SegmentChoice<OneBlockSpan>[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

const DOES_NOT_FIT_TEXT = 'does not fit';

export const NO_SECTIONS_TEXT = 'Not on these days';

export function toRowTimeText({ timeText, doesFit }: OneBlockRow): string {
  return doesFit ? timeText : DOES_NOT_FIT_TEXT;
}

export function toSectionLabel({ title, time, noteText, overMinutes }: OneBlockSection): string {
  const overText = overMinutes > 0 ? toOverText(overMinutes) : null;
  return [title, time, noteText, overText].filter(text => text !== null).join(', ');
}
