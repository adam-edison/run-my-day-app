import { AuthenticationLayout } from './AuthenticationLayout.component';
import { AuthenticationSubmit } from './AuthenticationSubmit.component';
import { EmailField } from './EmailField.component';
import { PasswordField } from './PasswordField.component';
import { useSignInForm } from '../hooks/use-sign-in-form.hook';

export function SignInScreen() {
  const form = useSignInForm();

  return (
    <AuthenticationLayout
      title="Sign in"
      alternateRoute={{
        prompt: 'New here?',
        pathname: '/create-account',
        label: 'Create an account',
      }}
      isSending={form.isSending}
    >
      <EmailField value={form.credentials.email} onChangeText={form.changeEmail} />
      <PasswordField
        value={form.credentials.password}
        autoComplete="current-password"
        onChangeText={form.changePassword}
        onSubmit={form.submit}
      />
      <AuthenticationSubmit
        title="Sign in"
        busyTitle="Authenticating..."
        errorMessage={form.errorMessage}
        isBusy={form.isSending}
        onPress={form.submit}
      />
    </AuthenticationLayout>
  );
}
