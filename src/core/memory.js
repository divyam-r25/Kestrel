import { DatabaseSync } from 'node:sqlite';

// Local memory: one SQLite file the user can copy, back up, or delete. FTS5 gives ranked keyword
// recall with zero dependencies. A vector index (sqlite-vec) can be layered on later behind the same API.
export class MemoryStore {
  constructor(path = ':memory:', { clock = () => Date.now() } = {}) {
    this.db = new DatabaseSync(path);
    this.clock = clock;
    this.db.exec(`
      PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS memories(id INTEGER PRIMARY KEY, kind TEXT NOT NULL, text TEXT NOT NULL, source TEXT, created INTEGER NOT NULL);
      CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(text, content='memories', content_rowid='id');
      CREATE TRIGGER IF NOT EXISTS memories_ai AFTER INSERT ON memories BEGIN INSERT INTO memories_fts(rowid,text) VALUES (new.id,new.text); END;
      CREATE TRIGGER IF NOT EXISTS memories_ad AFTER DELETE ON memories BEGIN INSERT INTO memories_fts(memories_fts,rowid,text) VALUES('delete',old.id,old.text); END;
      CREATE TABLE IF NOT EXISTS reminders(id INTEGER PRIMARY KEY, text TEXT NOT NULL, due INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0);
    `);
  }

  remember({ text, kind = 'fact', source = 'user' }) {
    const r = this.db.prepare('INSERT INTO memories(kind,text,source,created) VALUES (?,?,?,?)').run(kind, text, source, this.clock());
    return Number(r.lastInsertRowid);
  }

  // Query terms are quoted individually so user text can never inject FTS syntax.
  recall(query, { limit = 5, kind = null } = {}) {
    const terms = String(query).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
    if (!terms.length) return [];
    const match = terms.map((t) => `"${t}"`).join(' OR ');
    const sql = `SELECT m.id,m.kind,m.text,m.source,m.created,bm25(memories_fts) AS score
                 FROM memories_fts JOIN memories m ON m.id=memories_fts.rowid
                 WHERE memories_fts MATCH ? ${kind ? 'AND m.kind = ?' : ''} ORDER BY score LIMIT ?`;
    const params = kind ? [match, kind, limit] : [match, limit];
    return this.db.prepare(sql).all(...params).map((r) => ({ ...r }));
  }

  forget(id) { return Number(this.db.prepare('DELETE FROM memories WHERE id=?').run(id).changes) > 0; }
  count() { return this.db.prepare('SELECT COUNT(*) c FROM memories').get().c; }

  /**
   * Return up to `limit` most-recently-created memories without requiring an FTS query.
   * Used by the service's memory.list (no query).
   */
  listAll({ limit = 50, kind = null } = {}) {
    const sql = `SELECT id,kind,text,source,created FROM memories${kind ? ' WHERE kind=?' : ''} ORDER BY created DESC LIMIT ?`;
    const params = kind ? [kind, limit] : [limit];
    return this.db.prepare(sql).all(...params).map((r) => ({ ...r }));
  }

  /**
   * Complete and deterministic export of all memories and reminders using the real DB interface.
   * Deterministically ordered by primary key ascending.
   */
  exportAll() {
    const memories = this.db.prepare('SELECT id,kind,text,source,created FROM memories ORDER BY id ASC').all().map((r) => ({ ...r }));
    const reminders = this.db.prepare('SELECT id,text,due,done FROM reminders ORDER BY id ASC').all().map((r) => ({ ...r }));
    return {
      version: 1,
      exportedAt: this.clock(),
      count: memories.length,
      memories,
      reminders,
    };
  }

  /**
   * Safely import memories and reminders from a validated backup export.
   * Transactional and atomic.
   */
  importAll({ memories = [], reminders = [], overwrite = false } = {}) {
    if (!Array.isArray(memories) || !Array.isArray(reminders)) {
      throw new Error('memories and reminders must be arrays');
    }

    this.db.exec('BEGIN TRANSACTION;');
    try {
      if (overwrite) {
        this.db.exec('DELETE FROM memories; DELETE FROM reminders;');
      }

      const insertMem = this.db.prepare('INSERT INTO memories(kind,text,source,created) VALUES (?,?,?,?)');
      let memCount = 0;
      for (const m of memories) {
        if (!m || typeof m.text !== 'string' || !m.text.trim()) continue;
        const text = m.text.slice(0, 4000);
        const kind = typeof m.kind === 'string' && m.kind.trim() ? m.kind.slice(0, 32) : 'fact';
        const source = typeof m.source === 'string' && m.source.trim() ? m.source.slice(0, 64) : 'import';
        const created = Number.isFinite(Number(m.created)) ? Number(m.created) : this.clock();
        insertMem.run(kind, text, source, created);
        memCount++;
      }

      const insertRem = this.db.prepare('INSERT INTO reminders(text,due,done) VALUES (?,?,?)');
      let remCount = 0;
      for (const r of reminders) {
        if (!r || typeof r.text !== 'string' || !r.text.trim()) continue;
        const text = r.text.slice(0, 1000);
        const due = Number.isFinite(Number(r.due)) ? Number(r.due) : this.clock();
        const done = r.done ? 1 : 0;
        insertRem.run(text, due, done);
        remCount++;
      }

      this.db.exec('COMMIT;');
      return { importedMemories: memCount, importedReminders: remCount };
    } catch (e) {
      this.db.exec('ROLLBACK;');
      throw e;
    }
  }

  /**
   * Permanently clear all memories and reminders (user-initiated danger zone).
   */
  clear() {
    this.db.exec('BEGIN TRANSACTION;');
    try {
      this.db.exec('DELETE FROM memories; DELETE FROM reminders;');
      this.db.exec('COMMIT;');
      return { cleared: true };
    } catch (e) {
      this.db.exec('ROLLBACK;');
      throw e;
    }
  }

  addReminder(text, due) {
    return Number(this.db.prepare('INSERT INTO reminders(text,due) VALUES (?,?)').run(text, due).lastInsertRowid);
  }
  dueReminders(now = this.clock()) {
    return this.db.prepare('SELECT id,text,due FROM reminders WHERE done=0 AND due<=? ORDER BY due').all(now).map((r) => ({ ...r }));
  }
  upcomingReminders(limit = 10) {
    return this.db.prepare('SELECT id,text,due FROM reminders WHERE done=0 ORDER BY due LIMIT ?').all(limit).map((r) => ({ ...r }));
  }
  completeReminder(id) { return Number(this.db.prepare('UPDATE reminders SET done=1 WHERE id=?').run(id).changes) > 0; }
  close() { this.db.close(); }
}
