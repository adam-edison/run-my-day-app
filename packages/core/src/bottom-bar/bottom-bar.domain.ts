export interface BottomBarContents {
  lastOffset: number;
}

type BottomBarEvent =
  { type: 'pageScrolled'; offset: number; distanceToEnd: number } | { type: 'pageOpened' };

export interface BottomBarMachineTypes {
  context: BottomBarContents;
  events: BottomBarEvent;
}

export interface BottomBarPieceInput {
  context: BottomBarContents;
  event: BottomBarEvent;
}

export const initialBottomBarContents: BottomBarContents = { lastOffset: 0 };

export const bottomBarScrollDistance = 8;

export const pageEndDistance = 8;
