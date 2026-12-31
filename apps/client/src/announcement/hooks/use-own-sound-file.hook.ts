import { useAppClients } from '../../app.context';
import { useNotice } from '../../layout/hooks/use-notice.hook';
import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';

export function useOwnSoundFile(): () => Promise<void> {
  const { defaultSoundApi, soundPicker } = useAppClients();
  const notice = useNotice();
  useNoticeToast(notice);

  return async () => {
    const picked = await soundPicker.pickSound();

    if (picked?.type === 'notASound') {
      notice.show('This file is not a sound. Choose another file.');
    }

    if (picked?.type === 'sound') {
      notice.close();
      await defaultSoundApi.saveOwnSound(picked.sound);
    }
  };
}
