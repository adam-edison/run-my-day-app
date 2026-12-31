import { PageMessage } from '../../layout/components/PageMessage.component';
import type { BlockListMessageProps } from '../block.domain';

export function BlockListMessage({ phase, onRetry }: BlockListMessageProps) {
  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your blocks…" />;
  }

  return <PageMessage kind="failed" message="Your blocks could not be loaded." onRetry={onRetry} />;
}
