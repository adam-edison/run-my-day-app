import { toOverText } from '@run-my-day/core/block-screen';

import { OverduePill } from '../../task/components/OverduePill.component';
import type { OverTextProps } from '../block.domain';

export function OverText({ minutes }: OverTextProps) {
  return <OverduePill text={toOverText(minutes)} />;
}
