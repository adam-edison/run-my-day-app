import { useBlockLists } from '../../block/hooks/use-block-lists.hook';
import type { OneBlockPlanScreenProps } from '../one-block-plan.domain';
import { OneBlockPlan } from './OneBlockPlan.component';
import { OneBlockPlanMessage } from './OneBlockPlanMessage.component';

export function OneBlockPlanScreen({ blockId }: OneBlockPlanScreenProps) {
  const { hasFailed, moment, refresh } = useBlockLists();

  if (hasFailed || moment === null) {
    return <OneBlockPlanMessage phase={hasFailed ? 'loadFailed' : 'loading'} onRetry={refresh} />;
  }

  const block = moment.blocks.find(({ id }) => id === blockId);

  if (block === undefined) {
    return <OneBlockPlanMessage phase="notFound" onRetry={refresh} />;
  }

  if (moment.calendarRead.lastReadAt === null) {
    return <OneBlockPlanMessage phase="neverRead" onRetry={refresh} />;
  }

  return <OneBlockPlan blockId={blockId} name={block.name} moment={moment} />;
}
