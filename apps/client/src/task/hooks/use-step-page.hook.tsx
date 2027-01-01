import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { useSaveProblemToast } from '../../layout/hooks/use-save-problem-toast.hook';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import type { StepPageInput } from '../step-page.domain';
import { toStepPageProblem } from '../task.messages';

export function useStepPage({
  state,
  textAbove,
  backLabel,
  isErrorShown = false,
  onBack,
}: StepPageInput): void {
  const problem = toStepPageProblem(state, isErrorShown);
  useScreenTitleNote({ text: textAbove, place: 'above' });
  useScreenHeaderActions({
    start: <IconButton label={backLabel} icon={ArrowLeft} isInBar onPress={onBack} />,
    end: null,
  });
  useSaveProblemToast(problem, state.saveStatus === 'saving');
}
