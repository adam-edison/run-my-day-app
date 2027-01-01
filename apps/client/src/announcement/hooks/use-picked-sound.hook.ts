import { useAppClients } from '../../app.context';
import { useNotice } from '../../layout/hooks/use-notice.hook';
import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';
import { SOUND_NOT_SAVED } from '../../own-sound/own-sound.messages';
import type { NewOwnSound } from '../default-sound.domain';

export function usePickedSound(): (
  save: (sound: NewOwnSound) => Promise<unknown>
) => Promise<void> {
  const { soundPicker } = useAppClients();
  const notice = useNotice();
  useNoticeToast(notice);

  return async save => {
    const picked = await soundPicker.pickSound();

    if (picked?.type === 'notASound') {
      notice.show('This file is not a sound. Choose another file.');
    }

    if (picked?.type === 'sound') {
      notice.close();
      await save(picked.sound).catch(() => notice.show(SOUND_NOT_SAVED));
    }
  };
}
