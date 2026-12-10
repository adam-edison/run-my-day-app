import { useState } from 'react';

import { createAppClients } from '../app.container';
import { AppClientsContext } from '../app.context';
import { AuthenticationSendingProvider } from '../authentication/components/AuthenticationSendingProvider.component';
import { ProtectedStack } from '../authentication/components/ProtectedStack.component';

export default function RootLayout() {
  const [clients] = useState(createAppClients);

  return (
    <AppClientsContext value={clients}>
      <AuthenticationSendingProvider>
        <ProtectedStack />
      </AuthenticationSendingProvider>
    </AppClientsContext>
  );
}
