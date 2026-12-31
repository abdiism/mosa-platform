import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Database as SqlJsDatabase, SqlValue } from 'sql.js';
import { env } from '../config/env.ts';
import { applySchema } from './schema.ts';
import { seedDatabase } from './seed.ts';
import type { SQLInputValue, SqlDatabase, SqlStatement } from './types.ts';

let activeDb: SqlDatabase | null = null;

type NativeSqliteModule = {
  DatabaseSync: new (
    location: string,
    options?: { enableForeignKeyConstraints?: boolean; timeout?: number },
  ) => SqlDatabase;
};

function resolveModuleBaseUrl(): string {
  if (typeof import.meta !== 'undefined' && typeof import.meta.url === 'string' && import.meta.url) {
    return import.meta.url;
  }
  if (typeof __filename !== 'undefined') {
    return pathToFileURL(__filename).href;
  }
  return pathToFileURL(path.resolve(process.cwd(), 'package.json')).href;
}

function getSafeRequire(): NodeRequire {
  return createRequire(resolveModuleBaseUrl());
}

function loadNativeSqliteSync(): NativeSqliteModule | null {
  try {
    const req = getSafeRequire();
    const specifier = 'node:' + 'sqlite';
    return req(specifier) as NativeSqliteModule;
  } catch {
    return null;
  }
}

async function loadNativeSqliteAsync(): Promise<NativeSqliteModule | null> {
  try {
    const specifier = 'node:' + 'sqlite';
    return (await import(specifier)) as NativeSqliteModule;
  } catch {
    return loadNativeSqliteSync();
  }
}

function normalizeSqlJsParam(value: SQLInputValue): SqlValue {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value === 'bigint') {
    return Number(value);
  }
  return value;
}

function resolveSqlJsWasmPath(): string | null {
  const currentDir =
    typeof __dirname !== 'undefined'
      ? __dirname
      : import.meta.url
        ? path.dirname(fileURLToPath(import.meta.url))
        : process.cwd();
  const candidates: string[] = [];

  try {
    const req = getSafeRequire();
    candidates.push(req.resolve('sql.js/dist/sql-wasm.wasm'));
  } catch {
    // Fallback to relative path probing when resolve is unavailable inside bundles.
  }

  candidates.push(
    path.resolve(currentDir, '../../../node_modules/sql.js/dist/sql-wasm.wasm'),
    path.resolve(currentDir, '../../node_modules/sql.js/dist/sql-wasm.wasm'),
    path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
    path.resolve(process.cwd(), 'backend/node_modules/sql.js/dist/sql-wasm.wasm'),
  );

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function wrapSqlJsDatabase(rawDb: SqlJsDatabase, targetPath: string): SqlDatabase {
  let txDepth = 0;

  const persistIfNeeded = (): void => {
    if (targetPath === ':memory:' || txDepth > 0) {
      return;
    }
    try {
      const exported = rawDb.export();
      const tmpPath = `${targetPath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, exported);
      fs.renameSync(tmpPath, targetPath);
    } catch {
      // Non-fatal in ephemeral read-only environments; warm memory copy stays authoritative.
    }
  };

  return {
    exec(sql: string): void {
      const upper = sql.toUpperCase();
      if (/\bBEGIN\b/.test(upper)) {
        txDepth += 1;
      }
      rawDb.exec(sql);
      if (/\bCOMMIT\b|\bROLLBACK\b/.test(upper)) {
        txDepth = Math.max(0, txDepth - 1);
        if (/\bCOMMIT\b/.test(upper)) {
          persistIfNeeded();
        }
      }
    },

    prepare(sql: string): SqlStatement {
      return {
        get(...params: SQLInputValue[]): Record<string, unknown> | undefined {
          const stmt = rawDb.prepare(sql);
          try {
            if (params.length > 0) {
              stmt.bind(params.map(normalizeSqlJsParam));
            }
            if (!stmt.step()) {
              return undefined;
            }
            return stmt.getAsObject() as Record<string, unknown>;
          } finally {
            stmt.free();
          }
        },

        all(...params: SQLInputValue[]): Record<string, unknown>[] {
          const stmt = rawDb.prepare(sql);
          try {
            if (params.length > 0) {
              stmt.bind(params.map(normalizeSqlJsParam));
            }
            const rows: Record<string, unknown>[] = [];
            while (stmt.step()) {
              rows.push(stmt.getAsObject() as Record<string, unknown>);
            }
            return rows;
          } finally {
            stmt.free();
          }
        },

        run(...params: SQLInputValue[]): { changes: number; lastInsertRowid: number } {
          const stmt = rawDb.prepare(sql);
          try {
            if (params.length > 0) {
              stmt.bind(params.map(normalizeSqlJsParam));
            }
            stmt.step();
          } finally {
            stmt.free();
          }
          const changes = rawDb.getRowsModified();
          const rowIdResult = rawDb.exec('SELECT last_insert_rowid() AS id');
          const rawId = rowIdResult[0]?.values?.[0]?.[0];
          const lastInsertRowid = typeof rawId === 'number' ? rawId : Number(rawId ?? 0);
          persistIfNeeded();
          return { changes, lastInsertRowid };
        },
      };
    },

    close(): void {
      persistIfNeeded();
      rawDb.close();
    },
  };
}

function finalizeDbInitialization(db: SqlDatabase): SqlDatabase {
  applySchema(db);
  seedDatabase(db);
  activeDb = db;
  return db;
}

/**
 * Initializes the SQLite database synchronously using Node's native `node:sqlite` driver.
 */
export function initDatabase(dbPath?: string): SqlDatabase {
  const targetPath = dbPath ?? env.DB_PATH;
  closeDatabase();

  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const nativeSqlite = loadNativeSqliteSync();
  if (!nativeSqlite) {
    throw new Error(
      'Native node:sqlite is unavailable in this runtime. Call initDatabaseAsync() for sql.js WASM fallback.',
    );
  }

  const db = new nativeSqlite.DatabaseSync(targetPath, {
    enableForeignKeyConstraints: true,
    timeout: 5000,
  });

  if (targetPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  return finalizeDbInitialization(db);
}

/**
 * Initializes the SQLite database asynchronously, falling back cleanly to `sql.js` WASM
 * in serverless environments (such as Netlify Functions on AWS Lambda) where `node:sqlite` may be absent.
 */
export async function initDatabaseAsync(dbPath?: string): Promise<SqlDatabase> {
  const targetPath = dbPath ?? env.DB_PATH;
  closeDatabase();

  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const preferSqlJs = process.env.MOSA_DB_ENGINE === 'sqljs';
  const nativeSqlite = preferSqlJs ? null : await loadNativeSqliteAsync();

  if (nativeSqlite) {
    const db = new nativeSqlite.DatabaseSync(targetPath, {
      enableForeignKeyConstraints: true,
      timeout: 5000,
    });
    if (targetPath !== ':memory:') {
      db.exec('PRAGMA journal_mode = WAL;');
    }
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec('PRAGMA busy_timeout = 5000;');
    return finalizeDbInitialization(db);
  }

  const sqlJsModule = await import('sql.js');
  const initSqlJs =
    sqlJsModule.default ??
    (sqlJsModule as unknown as {
      default?: typeof import('sql.js').default;
    }).default ??
    (sqlJsModule as unknown as typeof import('sql.js').default);

  const wasmPath = resolveSqlJsWasmPath();
  let wasmBinary: ArrayBuffer | undefined;
  if (wasmPath) {
    const rawWasm = fs.readFileSync(wasmPath);
    wasmBinary = rawWasm.buffer.slice(
      rawWasm.byteOffset,
      rawWasm.byteOffset + rawWasm.byteLength,
    );
  }
  const SQL = await initSqlJs(wasmBinary ? { wasmBinary } : undefined);

  let initialData: Uint8Array | undefined;
  if (targetPath !== ':memory:' && fs.existsSync(targetPath)) {
    try {
      initialData = new Uint8Array(fs.readFileSync(targetPath));
    } catch {
      initialData = undefined;
    }
  }

  const rawDb = new SQL.Database(initialData);
  const db = wrapSqlJsDatabase(rawDb, targetPath);
  db.exec('PRAGMA foreign_keys = ON;');
  return finalizeDbInitialization(db);
}

/**
 * Returns the active SqlDatabase handle or throws if initialization has not run.
 */
export function getDb(): SqlDatabase {
  if (!activeDb) {
    throw new Error('Database not initialized. Call initDatabase() before querying.');
  }
  return activeDb;
}

/**
 * Closes the active database connection cleanly.
 */
export function closeDatabase(): void {
  if (activeDb) {
    try {
      activeDb.close();
    } catch {
      // Ignore already-closed handles.
    } finally {
      activeDb = null;
    }
  }
}

/**
 * Executes a synchronous callback inside an atomic SQLite transaction.
 */
export function withTransaction<T>(db: SqlDatabase, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors if connection is already closed.
    }
    throw error;
  }
}
