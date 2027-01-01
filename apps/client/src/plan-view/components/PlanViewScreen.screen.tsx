import { useBlockLists } from '../../block/hooks/use-block-lists.hook';
import { PlanView } from './PlanView.component';
import { PlanViewMessage } from './PlanViewMessage.component';

export function PlanViewScreen() {
  const { hasFailed, moment, refresh } = useBlockLists();

  if (hasFailed || moment === null) {
    return <PlanViewMessage phase={hasFailed ? 'loadFailed' : 'loading'} onRetry={refresh} />;
  }

  if (moment.calendarRead.lastReadAt === null) {
    return <PlanViewMessage phase="neverRead" onRetry={refresh} />;
  }

  return <PlanView moment={moment} />;
}
