import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';

export type DeviceDatabase = ExpoSQLiteDatabase;

export interface DeviceDatabaseInterface {
  open(): Promise<DeviceDatabase>;
}
