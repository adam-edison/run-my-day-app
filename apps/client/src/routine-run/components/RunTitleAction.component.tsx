import { useSettledStart } from '../hooks/use-settled-start.hook';
import type { RunStartInput } from '../routine-run.domain';
import { RunTitleButton } from './RunTitleButton.component';

export function RunTitleAction(input: RunStartInput) {
  const start = useSettledStart(input);
  return <RunTitleButton {...start} />;
}
