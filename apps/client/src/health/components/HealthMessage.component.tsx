import { Text } from 'react-native';

import { useHealthMessage } from '../hooks/use-health-message.hook';

export function HealthMessage() {
  const message = useHealthMessage();
  return <Text aria-live="polite">{message}</Text>;
}
