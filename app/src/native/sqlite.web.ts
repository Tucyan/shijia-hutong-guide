import type { SqliteExecutor } from '../db/types';

/**
 * Web 预览端不加载 Android 原生 SQLite 模块；返回 null 触发 DataRepository 的 Web 回退存储。
 */
export function isNativeSqliteAvailable(): boolean {
  return false;
}

export function createSqliteExecutor(): SqliteExecutor | null {
  return null;
}
