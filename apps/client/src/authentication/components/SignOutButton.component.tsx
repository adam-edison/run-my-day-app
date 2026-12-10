import { useAppClients } from '../../app.context';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { SubmitButton } from '../../form/components/SubmitButton.component';
import { useSignOut } from '../hooks/use-sign-out.hook';

export function SignOutButton() {
  const { authentication } = useAppClients();
  const signOut = useSignOut(authentication);

  return (
    <>
      <FormErrorMessage message={signOut.errorMessage} />
      <SubmitButton
        title="Sign out"
        busyTitle="Signing out..."
        isBusy={signOut.isSending}
        onPress={signOut.submit}
      />
    </>
  );
}
