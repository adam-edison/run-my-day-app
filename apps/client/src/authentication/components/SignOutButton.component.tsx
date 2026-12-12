import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useSignOut } from '../hooks/use-sign-out.hook';

export function SignOutButton() {
  const signOut = useSignOut();

  return (
    <>
      <MenuItem
        label={signOut.isSending ? 'Signing out...' : 'Sign out'}
        isBusy={signOut.isSending}
        onPress={signOut.submit}
      />
      <FormErrorMessage message={signOut.errorMessage} />
    </>
  );
}
