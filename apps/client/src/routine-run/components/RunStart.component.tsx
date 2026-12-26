import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import type { RunStartProps } from '../routine-run.domain';
import { MinimizeButton } from './MinimizeButton.component';

export function RunStart({ phase, onRetry, onMinimize }: RunStartProps) {
  useScreenHeaderActions({ start: <MinimizeButton onPress={onMinimize} />, end: null });

  return phase === 'loadFailed' ? (
    <PageMessage kind="failed" message="The routine could not be loaded." onRetry={onRetry} />
  ) : (
    <PageMessage kind="loading" message="Loading the routine…" />
  );
}
