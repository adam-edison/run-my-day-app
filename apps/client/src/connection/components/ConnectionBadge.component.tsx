import { useContext } from 'react';

import { ConnectionContext } from '../connection.context';
import { ConnectingBadge } from './ConnectingBadge.component';
import { OfflineBadge } from './OfflineBadge.component';

export function ConnectionBadge() {
  const connection = useContext(ConnectionContext);

  if (connection.status === 'connecting') {
    return <ConnectingBadge />;
  }

  if (connection.status === 'offline') {
    return <OfflineBadge connection={connection} />;
  }

  return null;
}
