import { useAppClients } from '../../app.context';
import { AuthenticationLayout } from './AuthenticationLayout.component';
import { EmailField } from './EmailField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { PasswordField } from './PasswordField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { useSignInForm } from '../hooks/use-sign-in-form.hook';

export function SignInScreen() {
  const { authentication } = useAppClients();
  const form = useSignInForm(authentication);

  return (
    <AuthenticationLayout
      title="Sign in"
      alternateRoute={{ href: '/create-account', label: 'Create an account' }}
      isSending={form.isSending}
    >
      <EmailField value={form.email} onChangeText={form.setEmail} />
      <PasswordField
        value={form.password}
        autoComplete="current-password"
        onChangeText={form.setPassword}
        onSubmit={form.submitForm}
      />
      <FormErrorMessage message={form.errorMessage} />
      <SubmitButton
        title="Sign in"
        busyTitle="Authenticating..."
        isBusy={form.isSending}
        onPress={form.submitForm}
      />
    </AuthenticationLayout>
  );
}
