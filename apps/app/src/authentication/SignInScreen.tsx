import { Link } from 'expo-router';

import { AuthenticationLayout } from './AuthenticationLayout';
import { EmailField } from './EmailField';
import { FormErrorMessage } from '../form/FormErrorMessage';
import { PasswordField } from './PasswordField';
import { SubmitButton } from '../form/SubmitButton';
import { useSignInForm } from './use-sign-in-form';

export function SignInScreen() {
  const form = useSignInForm();

  return (
    <AuthenticationLayout title="Sign in">
      <EmailField value={form.email} onChangeText={form.setEmail} />
      <PasswordField
        value={form.password}
        autoComplete="current-password"
        onChangeText={form.setPassword}
        onSubmit={form.submitSignIn}
      />
      <FormErrorMessage message={form.errorMessage} />
      <SubmitButton title="Sign in" isBusy={form.isSending} onPress={form.submitSignIn} />
      <Link href="/create-account">Create an account</Link>
    </AuthenticationLayout>
  );
}
