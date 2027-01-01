import ChevronRight from 'lucide-react-native/icons/chevron-right';

import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { useMusicText } from '../../music-setting/hooks/use-music-text.hook';
import type { StepMusicRowProps } from '../step-page.domain';
import { SettingValueRow } from '../../layout/components/SettingValueRow.component';

export function StepMusicRow({ music, canEdit, onPress }: StepMusicRowProps) {
  const text = useMusicText(music);

  return (
    <>
      <SectionHeader title="Music" />
      <SettingValueRow
        label="Music"
        value={text}
        arrow={ChevronRight}
        canEdit={canEdit}
        onPress={onPress}
      />
    </>
  );
}
