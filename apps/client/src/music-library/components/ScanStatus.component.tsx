import type { ScanProgress } from '@run-my-day/core/music-library-screen';

import { ProgressRow } from '../../layout/components/ProgressRow.component';
import { toProgressText } from '../music-library.messages';

export function ScanStatus({ progress }: { progress: ScanProgress }) {
  return (
    <ProgressRow
      progressLabel="Scan progress"
      value={progress.readCount}
      total={progress.fileCount}
      text={toProgressText(progress)}
    />
  );
}
