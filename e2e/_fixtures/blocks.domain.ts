export type BlockContent = { routineId: string } | { taskViewId: string };

export interface BlockSetup {
  name: string;
  contents: BlockContent[];
}

export interface BlockPagesSetup {
  longName: string;
  routineId: string;
}
