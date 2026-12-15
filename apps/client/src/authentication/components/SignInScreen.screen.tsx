import { useAppClients } from '../../app.context';
import { SignInForm } from './SignInForm.component';

export function SignInScreen() {
  const { authenticationEffects } = useAppClients();

  return (
    <SignInForm
      effects={authenticationEffects}
      alternateRoute={{ prompt: 'New here?', href: '/create-account', label: 'Create an account' }}
    />
  );
}
