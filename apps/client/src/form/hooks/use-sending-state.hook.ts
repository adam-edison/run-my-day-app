import { useRef, useState } from 'react';

import type { SendingState } from '../form.domain';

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
    try {
      await send();
    } finally {
      changeSending(false);
    }
  }

  return { isSending, sendOnce };
}
