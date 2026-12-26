import type { PageListItemLayout, PageListProps } from './navigation.domain';

const pageHeaderCount = 1;

export const pageListWindow = {
  initialNumToRender: 12,
  maxToRenderPerBatch: 10,
  updateCellsBatchingPeriod: 20,
  windowSize: 3,
  onEndReachedThreshold: 2,
};

export function toItemLayouts<Item>(
  data: Item[],
  itemHeight: PageListProps<Item>['itemHeight']
): PageListItemLayout[] {
  let offset = 0;

  return data.map((item, index) => {
    const length = typeof itemHeight === 'number' ? itemHeight : itemHeight(item);
    const layout = { length, offset, index };
    offset += length;
    return layout;
  });
}

export function toStickyHeight(
  layouts: PageListItemLayout[],
  stickyIndices: number[] | undefined = []
): number {
  const heights = stickyIndices.map(index => layouts[index - pageHeaderCount]?.length ?? 0);
  return Math.max(0, ...heights);
}

export function toStickyIndices<Item>(
  data: Item[],
  isSticky: PageListProps<Item>['isSticky']
): number[] | undefined {
  if (isSticky === undefined) {
    return undefined;
  }

  return data.flatMap((item, index) => (isSticky(item) ? [index + pageHeaderCount] : []));
}
