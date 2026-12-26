import { PageMessage } from '../../layout/components/PageMessage.component';
import type { RoutineListProps } from '../routine.domain';
import { RoutineItems } from './RoutineItems.component';

export function RoutineList({ view, routines, onRetry }: RoutineListProps) {
  if (view === 'loading') {
    return <PageMessage kind="loading" message="Loading your routines…" />;
  }

  if (view === 'loadFailed') {
    return (
      <PageMessage kind="failed" message="Your routines could not be loaded." onRetry={onRetry} />
    );
  }

  if (view === 'empty') {
    return <PageMessage kind="empty" message="No routines yet." />;
  }

  return <RoutineItems routines={routines} />;
}
