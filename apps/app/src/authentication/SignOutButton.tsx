import { FormErrorMessage } from '../form/FormErrorMessage';
import { SubmitButton } from '../form/SubmitButton';
import { useSignOut } from './use-sign-out';

export function SignOutButton() {
  const signOut = useSignOut();

  return (
    <>
      <FormErrorMessage message={signOut.errorMessage} />
      <SubmitButton title="Sign out" isBusy={signOut.isSending} onPress={signOut.submitSignOut} />
    </>
  );
}
