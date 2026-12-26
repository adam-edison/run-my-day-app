import { router } from 'expo-router';
import ChartNoAxesColumn from 'lucide-react-native/icons/chart-no-axes-column';
import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';

import { IconButton } from '../../form/components/IconButton.component';
import type { RoutineRunButtonProps } from '../routine.domain';

const looks = {
  running: { icon: ChartNoAxesColumn, verb: 'Open the run of' },
  paused: { icon: Pause, verb: 'Resume' },
  none: { icon: Play, verb: 'Start' },
};

export function RoutineRunButton({ id, name, runPhase, onResume }: RoutineRunButtonProps) {
  const { icon, verb } = looks[runPhase];

  return (
    <IconButton
      label={`${verb} ${name}`}
      icon={icon}
      isInBar
      onPress={() => {
        if (runPhase === 'paused') {
          onResume();
        }
        router.push({ pathname: '/routines/[id]/run', params: { id } });
      }}
    />
  );
}
