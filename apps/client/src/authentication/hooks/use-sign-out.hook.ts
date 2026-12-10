import { useAppClients } from '../../app.context';
import { useAuthenticationRequest } from './use-authentication-request.hook';

export function useSignOut() {
  const { authentication, rememberedSignIn, signInReload } = useAppClients();
  const { errorMessage, isSending, submit } = useAuthenticationRequest({
    send: authentication.signOut.bind(authentication),
    onSuccess() {
      rememberedSignIn.remove();
      signInReload.reloadSignIn();
    },
  });

  return { errorMessage, isSending, submit };
}
