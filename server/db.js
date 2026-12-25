import "dotenv/config";
import pg from "pg";
import Database from "better-sqlite3";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) throw new Error("DATABASE_URL is missing from .env");

export const isSqlite = dbUrl.startsWith("sqlite:");

let pgPool;
let sqliteDb;

function connectPg() {
  if (pgPool) return pgPool;
  const url = new URL(dbUrl);
  pgPool = new pg.Pool({
    host: url.hostname,
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl:
      url.hostname === "localhost" || url.hostname === "127.0.0.1"
        ? false
        : { rejectUnauthorized: true, servername: url.hostname },
    max: 3,
    connectionTimeoutMillis: 30000,
    idleTimeoutMillis: 10000,
    keepAlive: true,
  });
  pgPool.on("error", (error) =>
    console.error("Idle database connection error:", error.message),
  );
  return pgPool;
}

function connectSqlite() {
  if (sqliteDb) return sqliteDb;
  const filePath = dbUrl.replace(/^sqlite:/, "");
  sqliteDb = new Database(filePath);
  sqliteDb.pragma("journal_mode = WAL");
  sqliteDb.pragma("foreign_keys = ON");
  const schemaPath = fileURLToPath(
    new URL("./schema.sqlite.sql", import.meta.url),
  );
  sqliteDb.exec(readFileSync(schemaPath, "utf8"));
  return sqliteDb;
}

function toSqlite(sql, args = []) {
  const expandedArgs = [];
  const sqliteSql = sql
    .replace(/\bstudio\./g, "")
    .replace(/now\(\)\s*\+\s*interval\s*'([^']+)'/gi, "datetime('now', '+$1')")
    .replace(/now\(\)\s*-\s*interval\s*'([^']+)'/gi, "datetime('now', '-$1')")
    .replace(/\bnow\(\)/gi, "datetime('now')")
    .replace(/\btrue\b/gi, "1")
    .replace(/\bfalse\b/gi, "0")
    .replace(/\$(\d+)/g, (_, num) => {
      const val = args[Number(num) - 1];
      expandedArgs.push(typeof val === "boolean" ? (val ? 1 : 0) : val);
      return "?";
    });
  return { sqliteSql, expandedArgs };
}

function querySqlite(sql, args = []) {
  const db = connectSqlite();
  const { sqliteSql, expandedArgs } = toSqlite(sql, args);

  if (sqliteSql.trim().includes(";")) {
    db.exec(sqliteSql);
    return { rows: [], rowCount: 0 };
  }

  const stmt = db.prepare(sqliteSql);
  if (stmt.reader) {
    return { rows: stmt.all(...expandedArgs) };
  }
  const info = stmt.run(...expandedArgs);
  return { rows: [], rowCount: info.changes };
}

export const pool = {
  query: (sql, args) =>
    isSqlite
      ? Promise.resolve(querySqlite(sql, args))
      : connectPg().query(sql, args),
  end: () => (isSqlite ? sqliteDb?.close() : pgPool?.end()),
};

export const query = (sql, args) => pool.query(sql, args);