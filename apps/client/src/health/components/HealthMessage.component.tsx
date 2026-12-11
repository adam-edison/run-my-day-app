import { useState } from 'react';
import { Text } from 'react-native';

import { useAppClients } from '../../app.context';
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

  return <Text aria-live="polite">{message}</Text>;
}
