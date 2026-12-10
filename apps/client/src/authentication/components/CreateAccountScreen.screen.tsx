import { useAppClients } from '../../app.context';
import { AuthenticationLayout } from './AuthenticationLayout.component';
import { EmailField } from './EmailField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { PasswordField } from './PasswordField.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { useCreateAccountForm } from '../hooks/use-create-account-form.hook';

export function CreateAccountScreen() {
  const { authentication } = useAppClients();
  const form = useCreateAccountForm(authentication);

  return (
    <AuthenticationLayout
      title="Create an account"
      alternateRoute={{ href: '/sign-in', label: 'Sign in to an existing account' }}
      isSending={form.isSending}
    >
      <FormField label="Name" value={form.name} onChangeText={form.setName} autoComplete="name" />
      <EmailField value={form.email} onChangeText={form.setEmail} />
      <PasswordField
        value={form.password}
        autoComplete="new-password"
        onChangeText={form.setPassword}
        onSubmit={form.submitForm}
      />
      <FormErrorMessage message={form.errorMessage} />
      <SubmitButton
        title="Create account"
        busyTitle="Creating your account..."
        isBusy={form.isSending}
        onPress={form.submitForm}
      />
    </AuthenticationLayout>
  );
}
