import { useContext } from 'react';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { CaptureContext } from '../../navigation/capture.context';
import type { RoutineListMessageProps } from '../routine.domain';

export function RoutineListMessage({ view, onRetry }: RoutineListMessageProps) {
  const openCapture = useContext(CaptureContext);

  if (view === 'loading') {
    return <PageMessage kind="loading" message="Loading your routines…" />;
  }

  if (view === 'loadFailed') {
    return (
      <PageMessage kind="failed" message="Your routines could not be loaded." onRetry={onRetry} />
    );
  }

  const addAction = { title: 'Add a routine', onPress: () => openCapture('routine') };
  return <PageMessage kind="empty" message="No routines yet." addAction={addAction} />;
}
