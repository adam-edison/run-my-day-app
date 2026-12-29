import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import type { RunSourceProps } from '../routine-run.domain';
import { RunStepsScreen } from './RunStepsScreen.screen';

export function RunStepsRoute({ source }: RunSourceProps) {
  return (
    <ScreenLayout title="Steps" hasList hidesRunBar hidesBottomBar>
      <RunStepsScreen source={source} />
    </ScreenLayout>
  );
}
