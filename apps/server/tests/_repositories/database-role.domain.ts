export interface ColumnLocation {
  schemaName: string;
  columnName: string;
}

export interface TableNameResult extends Record<string, unknown> {
  tableName: string;
}

export interface RoleBypassFlag extends Record<string, unknown> {
  canBypassRowSecurity: boolean;
}
