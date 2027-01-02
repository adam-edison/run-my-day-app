import { AuthenticationLayout } from './AuthenticationLayout.component';
import { AuthenticationSubmit } from './AuthenticationSubmit.component';
import { EmailField } from './EmailField.component';
import { FormField } from '../../form/components/FormField.component';
import { PasswordField } from './PasswordField.component';
import { PasswordStrengthMeter } from './PasswordStrengthMeter.component';
import { useCreateAccountForm } from '../hooks/use-create-account-form.hook';

export function CreateAccountScreen() {
  const form = useCreateAccountForm();

  return (
    <AuthenticationLayout
      title="Create an account"
      alternateRoute={{
        prompt: 'Already have an account?',
        pathname: '/sign-in',
        label: 'Sign in',
      }}
      isSending={form.isSending}
      isLong
    >
      <FormField
        label="Name"
        isCompact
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
        errorMessage={form.passwordError}
        hint={form.passwordHint}
        aboveInput={<PasswordStrengthMeter score={form.passwordScore} />}
      />
      {form.needsInvitationCode && (
        <FormField
          label="Invitation code"
          isCompact
          value={form.account.invitationCode ?? ''}
          onChangeText={form.changeInvitationCode}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect={false}
          onSubmitEditing={form.submit}
        />
      )}
      <AuthenticationSubmit
        title="Create account"
        busyTitle="Creating your account..."
        errorMessage={form.errorMessage}
        isBusy={form.isSending}
        onPress={form.submit}
      />
    </AuthenticationLayout>
  );
}
