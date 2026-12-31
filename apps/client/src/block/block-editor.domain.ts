import type { BlockScreenMoment } from '@run-my-day/core/block-screen';

import type { useBlockEditor } from './hooks/use-block-editor.hook';

export interface BlockEditorFormProps {
  editor: ReturnType<typeof useBlockEditor>;
  moment: BlockScreenMoment;
  onOpenAnnouncements: () => void;
}
