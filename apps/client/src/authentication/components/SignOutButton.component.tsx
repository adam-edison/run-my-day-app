import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { useSignOut } from '../hooks/use-sign-out.hook';

export function SignOutButton() {
  const signOut = useSignOut();

  return (
    <>
      <FormErrorMessage message={signOut.errorMessage} />
      <SubmitButton
        title="Sign out"
        variant="secondary"
        busyTitle="Signing out..."
        isBusy={signOut.isSending}
        onPress={signOut.submit}
      />
    </>
  );
}
