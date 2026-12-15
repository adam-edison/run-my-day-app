import { AuthenticationLayout } from './AuthenticationLayout.component';
import { EmailField } from './EmailField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { PasswordField } from './PasswordField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { useSignInForm } from '../hooks/use-sign-in-form.hook';
import type { SignInFormProps } from './authentication-layout.domain';

export function SignInForm({ effects, alternateRoute }: SignInFormProps) {
  const form = useSignInForm(effects);

  return (
    <AuthenticationLayout
      title="Sign in"
      alternateRoute={alternateRoute}
      isSending={form.isSending}
    >
      <EmailField value={form.credentials.email} onChangeText={form.changeEmail} />
      <PasswordField
        value={form.credentials.password}
        autoComplete="current-password"
        onChangeText={form.changePassword}
        onSubmit={form.submit}
      />
      <FormErrorMessage message={form.errorMessage} />
      <SubmitButton
        title="Sign in"
        busyTitle="Authenticating..."
        isBusy={form.isSending}
        onPress={form.submit}
      />
    </AuthenticationLayout>
  );
}
