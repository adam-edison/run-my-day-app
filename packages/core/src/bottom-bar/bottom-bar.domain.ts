export interface PageScroll {
  offset: number;
  visibleHeight: number;
}

export interface BottomBarContents {
  lastOffset: number;
  lastVisibleHeight: number | null;
}

type BottomBarEvent = ({ type: 'pageScrolled' } & PageScroll) | { type: 'pageOpened' };

export interface BottomBarMachineTypes {
  context: BottomBarContents;
  events: BottomBarEvent;
}

export interface BottomBarPieceInput {
  context: BottomBarContents;
  event: BottomBarEvent;
}

export const initialBottomBarContents: BottomBarContents = {
  lastOffset: 0,
  lastVisibleHeight: null,
};

export const bottomBarScrollDistance = 8;

export const bottomEdgeTolerance = 1;
