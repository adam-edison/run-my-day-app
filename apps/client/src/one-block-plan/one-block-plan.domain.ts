import type { OneBlockRow, OneBlockSection, PlanViewMoment } from '@run-my-day/core/plan-view';

export interface OneBlockPlanScreenProps {
  blockId: string;
}

export interface OneBlockPlanProps extends OneBlockPlanScreenProps {
  name: string;
  moment: PlanViewMoment;
}

export interface OneBlockPlanMessageProps {
  phase: 'loading' | 'loadFailed' | 'notFound' | 'neverRead';
  onRetry: () => void;
}

export interface OneBlockHeadingProps {
  section: OneBlockSection;
}

export interface PlannedRowLinkProps {
  row: OneBlockRow;
}

export type OneBlockItem =
  | { type: 'heading'; key: string; section: OneBlockSection }
  | { type: 'row'; key: string; row: OneBlockRow }
  | { type: 'noSections'; key: string };
