import ChevronRight from 'lucide-react-native/icons/chevron-right';

import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { useMusicText } from '../../music-setting/hooks/use-music-text.hook';
import type { StepMusicRowProps } from '../task.domain';
import { StepValueRow } from './StepValueRow.component';

export function StepMusicRow({ music, canEdit, onPress }: StepMusicRowProps) {
  const text = useMusicText(music);

  return (
    <>
      <SectionHeader title="Music" />
      <StepValueRow
        label="Music"
        value={text}
        arrow={ChevronRight}
        canEdit={canEdit}
        onPress={onPress}
      />
    </>
  );
}
