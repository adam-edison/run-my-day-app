import type { PlanViewMoment } from '@run-my-day/core/plan-view';

import type { useBlockEditor } from './hooks/use-block-editor.hook';

export interface BlockEditorFormProps {
  id: string;
  editor: ReturnType<typeof useBlockEditor>;
  moment: PlanViewMoment;
  onOpenAnnouncements: () => void;
}
