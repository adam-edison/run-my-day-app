import ChartNoAxesColumn from 'lucide-react-native/icons/chart-no-axes-column';
import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';

import { IconButton } from '../../form/components/IconButton.component';
import type { RoutineRunButtonProps } from '../routine.domain';

const looks = {
  running: { icon: ChartNoAxesColumn, verb: 'Open the run of', tone: 'focus' },
  paused: { icon: Pause, verb: 'Resume', tone: 'plain' },
  none: { icon: Play, verb: 'Start', tone: 'plain' },
} as const;

export function RoutineRunButton({ name, runPhase, onPress }: RoutineRunButtonProps) {
  const { icon, verb, tone } = looks[runPhase];
  return <IconButton label={`${verb} ${name}`} icon={icon} isInBar tone={tone} onPress={onPress} />;
}
