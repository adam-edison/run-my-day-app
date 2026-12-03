import { Link } from 'expo-router';

import { AuthenticationLayout } from './AuthenticationLayout';
import { EmailField } from './EmailField';
import { FormErrorMessage } from '../form/FormErrorMessage';
import { FormField } from '../form/FormField';
import { PasswordField } from './PasswordField';
import { SubmitButton } from '../form/SubmitButton';
import { useCreateAccountForm } from './use-create-account-form';

export function CreateAccountScreen() {
  const form = useCreateAccountForm();

  return (
    <AuthenticationLayout title="Create an account">
      <FormField label="Name" value={form.name} onChangeText={form.setName} autoComplete="name" />
      <EmailField value={form.email} onChangeText={form.setEmail} />
      <PasswordField
        value={form.password}
        autoComplete="new-password"
        onChangeText={form.setPassword}
        onSubmit={form.submitSignUp}
      />
      <FormErrorMessage message={form.errorMessage} />
      <SubmitButton title="Create account" isBusy={form.isSending} onPress={form.submitSignUp} />
      <Link href="/sign-in">Sign in to an existing account</Link>
    </AuthenticationLayout>
  );
}
