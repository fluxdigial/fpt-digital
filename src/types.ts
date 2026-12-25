export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_PASSWORD?: string;
  WRITER_PASSWORD?: string;
  STAFF_PASSWORD?: string;
  SESSION_SECRET?: string;
}
export type Role = 'manager' | 'writer' | 'staff';
export type Data = Record<string, unknown>;
export interface Op { c: string; id: string; data: Data | null; version: number }
export interface Session { username: string; role: Role }
