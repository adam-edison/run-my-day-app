import Music from 'lucide-react-native/icons/music';

import { DetailRow } from '../../layout/components/DetailRow.component';
import { useMusicText } from '../../music-setting/hooks/use-music-text.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { RoutineMusicRowProps } from '../routine.domain';

export function RoutineMusicRow({ music, canEdit, onPress }: RoutineMusicRowProps) {
  const colors = useThemeColors();
  const text = useMusicText(music);

  return (
    <DetailRow
      label="Music"
      value={text}
      icon={
        <Music size={16} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      }
      isOneLine
      arrow="dialog"
      isEmpty={music?.type !== 'playlist'}
      canPress={canEdit}
      onPress={onPress}
    />
  );
}
