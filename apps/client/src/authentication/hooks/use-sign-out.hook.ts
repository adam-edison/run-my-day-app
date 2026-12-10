import { useAppClients } from '../../app.context';
import type { AuthenticationInterface } from '../authentication.domain';
import { useAuthenticationRequest } from './use-authentication-request.hook';

export function useSignOut(authentication: AuthenticationInterface) {
  const { rememberedSignIn, signInReload } = useAppClients();
  const { errorMessage, isSending, submit } = useAuthenticationRequest({
    send: authentication.signOut.bind(authentication),
    onSuccess() {
      rememberedSignIn.remove();
      signInReload.reloadSignIn();
    },
  });

  return { errorMessage, isSending, submit };
}
