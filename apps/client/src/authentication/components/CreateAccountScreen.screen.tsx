import { AuthenticationLayout } from './AuthenticationLayout.component';
import { EmailField } from './EmailField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { FormField } from '../../form/components/FormField.component';
import { PasswordField } from './PasswordField.component';
import { PasswordStrengthMeter } from './PasswordStrengthMeter.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { useCreateAccountForm } from '../hooks/use-create-account-form.hook';

export function CreateAccountScreen() {
  const form = useCreateAccountForm();

  return (
    <AuthenticationLayout
      title="Create an account"
      alternateRoute={{ prompt: 'Already have an account?', href: '/sign-in', label: 'Sign in' }}
      isSending={form.isSending}
    >
      <FormField
        label="Name"
        value={form.account.name}
        onChangeText={form.changeName}
        autoComplete="name"
      />
      <EmailField value={form.account.email} onChangeText={form.changeEmail} />
      <PasswordField
        value={form.account.password}
        autoComplete="new-password"
        onChangeText={form.changePassword}
        onSubmit={form.submit}
        errorMessage={form.passwordMessage}
        aboveInput={
          form.passwordScore !== null && <PasswordStrengthMeter score={form.passwordScore} />
        }
      />
      <FormErrorMessage message={form.errorMessage} />
      <SubmitButton
        title="Create account"
        busyTitle="Creating your account..."
        isBusy={form.isSending}
        onPress={form.submit}
      />
    </AuthenticationLayout>
  );
}
