import type { DialogContentsProps } from '../layout.domain';
import { ScrollingDialogContents } from './ScrollingDialogContents.component';

export function DialogContents({ footer, scrollRequest, children }: DialogContentsProps) {
  if (footer === undefined) {
    return children;
  }

  return (
    <ScrollingDialogContents footer={footer} scrollRequest={scrollRequest}>
      {children}
    </ScrollingDialogContents>
  );
}
