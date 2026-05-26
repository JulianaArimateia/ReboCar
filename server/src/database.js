const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'rebocar.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

let _sql = null;

function save() {
  if (!_sql) return;
  const data = _sql.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function toParams(args) {
  if (args.length === 0) return [];
  if (args.length === 1 && Array.isArray(args[0])) return args[0];
  return args;
}

// Compatibility wrapper — same API as better-sqlite3
const db = {
  prepare(sql) {
    return {
      run(...args) {
        _sql.run(sql, toParams(args));
        save();
        return {};
      },
      get(...args) {
        const stmt = _sql.prepare(sql);
        stmt.bind(toParams(args));
        if (stmt.step()) {
          const obj = stmt.getAsObject();
          stmt.free();
          return obj;
        }
        stmt.free();
        return undefined;
      },
      all(...args) {
        const stmt = _sql.prepare(sql);
        const results = [];
        stmt.bind(toParams(args));
        while (stmt.step()) {
          results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
      },
    };
  },
  pragma(str) {
    try { _sql.run(`PRAGMA ${str}`); } catch (_) {}
  },
  exec(sql) {
    _sql.exec(sql);
  },
};

async function initDB() {
  const initSqlJs = require('sql.js');
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    _sql = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    _sql = new SQL.Database();
  }

  _sql.run('PRAGMA foreign_keys = ON');

  _sql.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      email      TEXT UNIQUE NOT NULL,
      password   TEXT NOT NULL,
      phone      TEXT NOT NULL,
      role       TEXT NOT NULL,
      cnh        TEXT,
      vehicle_model TEXT,
      vehicle_plate TEXT,
      status     TEXT DEFAULT 'offline',
      loc_lat    REAL,
      loc_lng    REAL,
      rating     REAL DEFAULT 5.0,
      total_ratings  INTEGER DEFAULT 0,
      total_services INTEGER DEFAULT 0,
      earnings   REAL DEFAULT 0,
      created_at INTEGER DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS requests (
      id                   TEXT PRIMARY KEY,
      client_id            TEXT NOT NULL,
      client_name          TEXT NOT NULL,
      client_phone         TEXT NOT NULL,
      driver_id            TEXT,
      driver_name          TEXT,
      driver_phone         TEXT,
      driver_vehicle_model TEXT,
      driver_vehicle_plate TEXT,
      driver_loc_lat       REAL,
      driver_loc_lng       REAL,
      status               TEXT DEFAULT 'waiting',
      client_loc_lat       REAL NOT NULL,
      client_loc_lng       REAL NOT NULL,
      client_address       TEXT DEFAULT '',
      destination_address  TEXT DEFAULT '',
      vehicle_photo        TEXT,
      vehicle_model        TEXT DEFAULT '',
      vehicle_plate        TEXT DEFAULT '',
      problem_description  TEXT DEFAULT '',
      service_type         TEXT DEFAULT 'Guincho Plataforma',
      estimated_value      REAL,
      completion_photo     TEXT,
      created_at           INTEGER DEFAULT (unixepoch()),
      updated_at           INTEGER DEFAULT (unixepoch()),
      completed_at         INTEGER,
      FOREIGN KEY (client_id) REFERENCES users(id),
      FOREIGN KEY (driver_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS ratings (
      id          TEXT PRIMARY KEY,
      request_id  TEXT NOT NULL,
      client_id   TEXT NOT NULL,
      driver_id   TEXT NOT NULL,
      rating      INTEGER NOT NULL,
      comment     TEXT DEFAULT '',
      tags        TEXT DEFAULT '[]',
      created_at  INTEGER DEFAULT (unixepoch()),
      FOREIGN KEY (request_id) REFERENCES requests(id)
    );
  `);

  save();
}

db.initDB = initDB;
module.exports = db;
