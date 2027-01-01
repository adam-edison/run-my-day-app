import { BLOCK_NOT_FOUND_MESSAGE } from '../../block/block.messages';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { BackButton } from '../../navigation/components/BackButton.component';
import { NEVER_READ_MESSAGE } from '../../plan-view/plan-view.messages';
import {
  PLAN_LOAD_FAILED_MESSAGE,
  PLAN_LOADING_MESSAGE,
} from '../../task-view-plan/task-view-plan.messages';
import type { OneBlockPlanMessageProps } from '../one-block-plan.domain';

const pageMessages = {
  loading: { kind: 'loading', message: PLAN_LOADING_MESSAGE },
  loadFailed: { kind: 'failed', message: PLAN_LOAD_FAILED_MESSAGE },
  notFound: { kind: 'failed', message: BLOCK_NOT_FOUND_MESSAGE },
  neverRead: { kind: 'empty', message: NEVER_READ_MESSAGE },
} as const;

export function OneBlockPlanMessage({ phase, onRetry }: OneBlockPlanMessageProps) {
  return (
    <>
      <BackButton fallback="/blocks" />
      <PageMessage
        {...pageMessages[phase]}
        onRetry={phase === 'loadFailed' ? onRetry : undefined}
      />
    </>
  );
}
