import type { RoutineMusic } from '@run-my-day/core/run-music';

import { useSaveProblemToast } from '../../layout/hooks/use-save-problem-toast.hook';
import { useOpenRoutine } from '../routine-editor.context';
import { toRoutineSaveProblem } from '../routine.messages';

export function useRoutineMusic() {
  const { state, changeSettings } = useOpenRoutine();
  const { phase, name, music, isArchived, saveStatus } = state;
  const isLoaded = phase !== 'loading' && phase !== 'loadFailed';
  const problem = isLoaded ? toRoutineSaveProblem(state) : null;
  useSaveProblemToast(problem, saveStatus === 'saving');

  return {
    name,
    music,
    settings: state,
    isLoaded,
    canEdit: phase === 'ready' && !isArchived,
    changeSettings,
    changeMusic: (changed: RoutineMusic) => changeSettings({ music: changed }),
  };
}
