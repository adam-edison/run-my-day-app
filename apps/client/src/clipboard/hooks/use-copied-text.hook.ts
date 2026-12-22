import { useState } from 'react';

import { useAppClients } from '../../app.context';

export function useCopiedText(text: string) {
  const { clipboard } = useAppClients();
  const [copyState, setCopyState] = useState<'ready' | 'copied' | 'failed'>('ready');

  return {
    copyState,
    copy(): void {
      clipboard.copyText(text).then(
        () => setCopyState('copied'),
        () => setCopyState('failed')
      );
    },
  };
}
