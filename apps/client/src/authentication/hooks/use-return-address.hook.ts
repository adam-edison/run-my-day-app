import { router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useAppClients } from '../../app.context';
import { RETURN_ADDRESS_KEY } from '../authentication.domain';

const SIGN_IN_ADDRESSES = new Set(['/sign-in', '/create-account']);

export function useReturnAddress(isSignedIn: boolean, isExpired: boolean): void {
  const { keptInput } = useAppClients();
  const pathname = usePathname();
  const lastAddress = useRef<string | null>(null);

  useEffect(() => {
    if (isSignedIn && !SIGN_IN_ADDRESSES.has(pathname)) {
      lastAddress.current = pathname;
    }
  }, [isSignedIn, pathname]);

  useEffect(() => {
    if (isExpired && lastAddress.current !== null) {
      keptInput.keep(RETURN_ADDRESS_KEY, lastAddress.current);
    }
  }, [isExpired, keptInput]);

  useEffect(() => {
    const returnAddress = isSignedIn ? keptInput.read(RETURN_ADDRESS_KEY) : undefined;

    if (typeof returnAddress === 'string') {
      keptInput.remove(RETURN_ADDRESS_KEY);
      router.replace(returnAddress);
    }
  }, [isSignedIn, keptInput]);
}
