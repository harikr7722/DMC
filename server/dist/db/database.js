import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';
import { createSchema } from './schema.js';
let dbInstance = null;
export function getDb() {
    if (!dbInstance) {
        const dir = path.dirname(config.dbPath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        dbInstance = new DatabaseSync(config.dbPath);
        dbInstance.exec('PRAGMA journal_mode = WAL;');
        dbInstance.exec('PRAGMA foreign_keys = ON;');
        createSchema(dbInstance);
    }
    return dbInstance;
}
export function closeDb() {
    if (dbInstance) {
        dbInstance.close();
        dbInstance = null;
    }
}
export function withTransaction(fn) {
    const db = getDb();
    db.exec('BEGIN IMMEDIATE;');
    try {
        const result = fn(db);
        db.exec('COMMIT;');
        return result;
    }
    catch (err) {
        db.exec('ROLLBACK;');
        throw err;
    }
}
export function parseJson(raw, fallback) {
    if (!raw)
        return fallback;
    try {
        return JSON.parse(raw);
    }
    catch {
        return fallback;
    }
}
//# sourceMappingURL=database.js.map