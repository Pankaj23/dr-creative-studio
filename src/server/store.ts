import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { RequestRecord, Settings, FinancialEvent } from '../simulation/types.ts';

export class SimulationStore {
  readonly db: DatabaseSync;
  constructor(file: string) {
    if (file !== ':memory:') mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec(`PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
      CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS commands (actor TEXT NOT NULL, key TEXT NOT NULL, hash TEXT NOT NULL, response TEXT NOT NULL, PRIMARY KEY(actor,key));
      CREATE TABLE IF NOT EXISTS quotes (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES requests(id), data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS acceptances (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES requests(id), data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS invoices (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES requests(id), data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS financial_events (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES requests(id), data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, identity TEXT NOT NULL, csrf TEXT NOT NULL, expires INTEGER NOT NULL);`);
    for (const table of ['quotes', 'acceptances', 'invoices', 'financial_events']) {
      this.db.exec(`CREATE TRIGGER IF NOT EXISTS ${table}_immutable_update BEFORE UPDATE ON ${table} BEGIN SELECT RAISE(ABORT,'append-only record'); END;
        CREATE TRIGGER IF NOT EXISTS ${table}_immutable_delete BEFORE DELETE ON ${table} BEGIN SELECT RAISE(ABORT,'append-only record'); END;`);
    }
    if (!this.db.prepare('SELECT id FROM settings').get()) {
      this.db.prepare('INSERT INTO settings VALUES (1,?)').run(JSON.stringify({ marker: 'dr-creative-local-simulation-v1', now: Date.UTC(2026, 10, 15, 10), online: true, events: [] }));
    }
    if (this.settings().marker !== 'dr-creative-local-simulation-v1') throw new Error('Not a local simulation database');
  }
  transaction<T>(work: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result = work(); this.db.exec('COMMIT'); return result; }
    catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  settings(): Settings { return JSON.parse(this.db.prepare('SELECT data FROM settings WHERE id=1').get()!.data as string); }
  saveSettings(settings: Settings) { this.db.prepare('UPDATE settings SET data=? WHERE id=1').run(JSON.stringify(settings)); }
  get(id: string): RequestRecord | undefined { const row = this.db.prepare('SELECT data FROM requests WHERE id=?').get(id); return row ? JSON.parse(row.data as string) : undefined; }
  all(): RequestRecord[] { return this.db.prepare('SELECT data FROM requests ORDER BY rowid DESC').all().map(row => JSON.parse(row.data as string)); }
  save(record: RequestRecord) {
    const old = this.get(record.id);
    if (old && (old.submittedAt !== record.submittedAt || old.changeDeadline !== record.changeDeadline || old.ownerId !== record.ownerId || old.originalEstimate !== record.originalEstimate || old.delivery !== record.delivery || JSON.stringify(old.originalLines) !== JSON.stringify(record.originalLines))) throw new Error('Original request snapshot is immutable');
    if (old?.firstAcceptedAt !== undefined && (old.firstAcceptedAt !== record.firstAcceptedAt || old.paymentDeadline !== record.paymentDeadline)) throw new Error('First acceptance and payment deadline are immutable');
    this.db.prepare('INSERT INTO requests VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run(record.id, record.ownerId, JSON.stringify(record));
    for (const [table, values] of [['quotes', record.quotes], ['acceptances', record.acceptances], ['invoices', record.invoices]] as const) {
      for (const value of values) {
        const json = JSON.stringify(value);
        const existing = this.db.prepare(`SELECT data FROM ${table} WHERE id=?`).get(value.id);
        if (existing && existing.data !== json) throw new Error(`Immutable ${table} snapshot changed`);
        if (!existing) this.db.prepare(`INSERT INTO ${table} VALUES (?,?,?)`).run(value.id, record.id, json);
      }
    }
  }
  financial(id: string): FinancialEvent | undefined { const row = this.db.prepare('SELECT data FROM financial_events WHERE id=?').get(id); return row ? JSON.parse(row.data as string) : undefined; }
  addFinancial(event: FinancialEvent) { this.db.prepare('INSERT INTO financial_events VALUES (?,?,?)').run(event.id, event.requestId, JSON.stringify(event)); }
  close() { this.db.close(); }
}
