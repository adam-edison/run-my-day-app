import { PageMessage } from '../../layout/components/PageMessage.component';
import type { DayLoadMessageProps } from '../day-timeline.domain';

export function DayLoadMessage({ hasFailed, onRetry }: DayLoadMessageProps) {
  if (hasFailed) {
    return <PageMessage kind="failed" message="Your day could not be loaded." onRetry={onRetry} />;
  }

  return <PageMessage kind="loading" message="Loading your day…" />;
}
