import { MutedIcon } from '../../theme/components/MutedIcon.component';
import { historyKindIcons, type HistoryKindIconProps } from '../history.domain';

export function HistoryKindIcon({ kind }: HistoryKindIconProps) {
  return <MutedIcon icon={historyKindIcons[kind]} size={28} />;
}
