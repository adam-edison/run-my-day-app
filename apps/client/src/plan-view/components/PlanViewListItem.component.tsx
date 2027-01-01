import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import type { PlanViewItem } from '../plan-view.domain';
import { NoPlanViewBlocks } from './NoPlanViewBlocks.component';
import { PlanViewBlockItem } from './PlanViewBlockItem.component';
import { PlanViewTaskItem } from './PlanViewTaskItem.component';

export function PlanViewListItem({ item }: { item: PlanViewItem }) {
  if (item.type === 'day') {
    return <PageListHeader label={item.label} />;
  }

  if (item.type === 'noBlocks') {
    return <NoPlanViewBlocks text={item.text} />;
  }

  return item.type === 'block' ? (
    <PlanViewBlockItem block={item.block} isStriped={item.isStriped} />
  ) : (
    <PlanViewTaskItem row={item.row} isNow={item.isNow} />
  );
}
