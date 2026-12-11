import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useHealthMessage } from '../hooks/use-health-message.hook';

export function HealthMessage() {
  const { healthApi } = useAppClients();
  const [check, setCheck] = useState({ healthApi, key: 0 });

  if (check.healthApi !== healthApi) {
    setCheck({ healthApi, key: check.key + 1 });
  }

  return <ServerHealthMessage key={check.key} />;
}

function ServerHealthMessage() {
  const message = useHealthMessage();
  return (
    <ThemedText aria-live="polite" variant="muted">
      {message}
    </ThemedText>
  );
}
