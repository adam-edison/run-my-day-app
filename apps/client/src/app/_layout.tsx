import { AuthenticationSendingProvider } from '../authentication/AuthenticationSendingProvider.component';
import { ProtectedStack } from '../authentication/ProtectedStack.component';

export default function RootLayout() {
  return (
    <AuthenticationSendingProvider>
      <ProtectedStack />
    </AuthenticationSendingProvider>
  );
}
