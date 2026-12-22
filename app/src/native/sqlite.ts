import { NativeModules, Platform } from 'react-native';
import type { SqlParam, SqlRow, SqliteExecutor } from '../db/types';

interface NativeShijiaSqlite {
  open(): Promise<{ path: string; foreignKeys: boolean }>;
  exec(sql: string): Promise<void>;
  run(sql: string, params: SqlParam[] | null): Promise<{ changes: number }>;
  all(sql: string, params: SqlParam[] | null): Promise<SqlRow[]>;
  beginTransaction(): Promise<void>;
  commitTransaction(): Promise<void>;
  rollbackTransaction(): Promise<void>;
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string): Promise<void>;
  removeMeta(key: string): Promise<void>;
  close(): Promise<void>;
}

const nativeSqlite = NativeModules.ShijiaSqlite as NativeShijiaSqlite | undefined;

export function isNativeSqliteAvailable(): boolean {
  return Platform.OS === 'android' && Boolean(nativeSqlite);
}

/**
 * 创建 Android 本地 SQLite 执行器；若当前运行环境无原生模块（如 Web / 未链接 Jest），返回 null，
 * 由 DataRepository 自动回退到 Web/内存持久化实现。
 */
export function createSqliteExecutor(): SqliteExecutor | null {
  if (!isNativeSqliteAvailable() || !nativeSqlite) {
    return null;
  }

  let opened = false;
  const ensureOpen = async () => {
    if (!opened) {
      await nativeSqlite.open();
      opened = true;
    }
  };

  return {
    backend: 'android-sqlite',
    async exec(sql: string): Promise<void> {
      await ensureOpen();
      await nativeSqlite.exec(sql);
    },
    async run(sql: string, params: SqlParam[] = []): Promise<{ changes: number }> {
      await ensureOpen();
      return nativeSqlite.run(sql, params);
    },
    async all<T extends SqlRow = SqlRow>(
      sql: string,
      params: SqlParam[] = [],
    ): Promise<T[]> {
      await ensureOpen();
      const rows = await nativeSqlite.all(sql, params);
      return rows as T[];
    },
    async transaction<T>(fn: () => Promise<T>): Promise<T> {
      await ensureOpen();
      await nativeSqlite.beginTransaction();
      try {
        const result = await fn();
        await nativeSqlite.commitTransaction();
        return result;
      } catch (err) {
        try {
          await nativeSqlite.rollbackTransaction();
        } catch {
          // preserve original error
        }
        throw err;
      }
    },
    async getMeta(key: string): Promise<string | null> {
      return nativeSqlite.getMeta(key);
    },
    async setMeta(key: string, value: string): Promise<void> {
      await nativeSqlite.setMeta(key, value);
    },
    async removeMeta(key: string): Promise<void> {
      await nativeSqlite.removeMeta(key);
    },
    async close(): Promise<void> {
      if (opened) {
        await nativeSqlite.close();
        opened = false;
      }
    },
  };
}
