import { useState } from 'react';

import { createAppClients } from '../app.container';
import { AppClientsContext } from '../app.context';
import { ProtectedStack } from '../authentication/components/ProtectedStack.component';

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  const [clients] = useState(createAppClients);

  return (
    <AppClientsContext value={clients}>
      <ProtectedStack />
    </AppClientsContext>
  );
}
