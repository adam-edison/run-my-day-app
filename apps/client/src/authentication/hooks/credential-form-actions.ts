import type { CredentialsFormStore } from '../authentication.domain';

export function createCredentialFormActions(store: CredentialsFormStore) {
  return {
    changeEmail(email: string): void {
      store.send({ type: 'fieldChanged', field: 'email', value: email });
    },
    changePassword(password: string): void {
      store.send({ type: 'fieldChanged', field: 'password', value: password });
    },
  };
}
