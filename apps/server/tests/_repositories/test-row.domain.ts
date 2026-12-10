export interface QueryUserRowOwnerLabel {
  queryUserId: string;
  rowOwnerId: string;
  label: string;
}

export type QueryUserRowOwner = Omit<QueryUserRowOwnerLabel, 'label'>;

export interface QueryUserNewOwner {
  queryUserId: string;
  newOwnerId: string;
}

export type QueryUser = Pick<QueryUserRowOwner, 'queryUserId'>;

export type RowOwner = Pick<QueryUserRowOwner, 'rowOwnerId'>;

export type NewOwner = Pick<QueryUserNewOwner, 'newOwnerId'>;

export interface RowLabel {
  label: string;
}
