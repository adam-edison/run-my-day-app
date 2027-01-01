import { useContext } from 'react';

import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { SoundNoticeContext } from '../announcement.context';

export function SoundMessage() {
  const notice = useContext(SoundNoticeContext);
  return <ClosableToast message={notice?.message ?? null} onClose={() => notice?.close()} />;
}
