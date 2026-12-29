import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { useLeaveMovedRun } from '../hooks/use-run-elsewhere.hook';
import type { RunSourceProps } from '../routine-run.domain';
import { RunStepsScreen } from './RunStepsScreen.screen';

export function RunStepsRoute({ source }: RunSourceProps) {
  useLeaveMovedRun(source);

  return (
    <ScreenLayout title="Steps" hasList hidesRunBar hidesBottomBar>
      <RunStepsScreen source={source} />
    </ScreenLayout>
  );
}
