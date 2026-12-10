import { FormErrorMessage } from '../form/FormErrorMessage.component';
import { SubmitButton } from '../form/SubmitButton.component';
import { useSignOut } from './use-sign-out.hook';

export function SignOutButton() {
  const signOut = useSignOut();

  return (
    <>
      <FormErrorMessage message={signOut.errorMessage} />
      <SubmitButton
        title="Sign out"
        busyTitle="Signing out..."
        isBusy={signOut.isSending}
        onPress={signOut.submitSignOut}
      />
    </>
  );
}
