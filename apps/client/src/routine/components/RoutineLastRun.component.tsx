import Check from 'lucide-react-native/icons/check';

import { DetailRow } from '../../layout/components/DetailRow.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { RoutineLastRunProps } from '../routine.domain';

export function RoutineLastRun({ text }: RoutineLastRunProps) {
  const colors = useThemeColors();

  return (
    <DetailRow
      label="Last run"
      value={text}
      icon={
        <Check size={16} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      }
      isEmpty
    />
  );
}
