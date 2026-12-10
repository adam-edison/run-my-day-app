export interface ColumnLocation {
  schemaName: string;
  columnName: string;
}

export interface TableNameResult {
  tableName: string;
}

export interface RoleBypassFlag {
  canBypassRowSecurity: boolean;
}
