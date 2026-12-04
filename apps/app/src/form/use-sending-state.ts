import { useRef, useState } from 'react';

export interface SendingState {
  isSending: boolean;
  sendOnce: (send: () => Promise<void>) => Promise<void>;
}

export function useSendingState(): SendingState {
  const isSendingNow = useRef(false);
  const [isSending, setIsSending] = useState(false);

  function changeSending(nextIsSending: boolean): void {
    isSendingNow.current = nextIsSending;
    setIsSending(nextIsSending);
  }

  async function sendOnce(send: () => Promise<void>): Promise<void> {
    if (isSendingNow.current) {
      return;
    }

    changeSending(true);
    await send().finally(() => changeSending(false));
  }

  return { isSending, sendOnce };
}
