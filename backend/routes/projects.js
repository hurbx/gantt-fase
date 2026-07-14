import { Router } from 'express';
import { getDb } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', (req, res) => {
  const db = getDb();
  const rows = db.prepare(
    'SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC'
  ).all(req.user.userId);
  res.json(rows.map(mapRow));
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const row = db.prepare(
    'SELECT * FROM projects WHERE id = ? AND user_id = ?'
  ).get(req.params.id, req.user.userId);
  if (!row) return res.status(404).json({ error: 'Proyecto no encontrado' });
  res.json(mapRow(row));
});

router.post('/', (req, res) => {
  const db = getDb();
  const { id, name, createdAt, updatedAt, viewMode, tasks } = req.body;

  if (!id || !name) {
    return res.status(400).json({ error: 'id y name son requeridos' });
  }

  db.prepare(
    'INSERT INTO projects (id, user_id, name, created_at, updated_at, view_mode, tasks) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, req.user.userId, name, createdAt, updatedAt, viewMode || 'Week', JSON.stringify(tasks || []));

  db.prepare(
    'INSERT OR IGNORE INTO history (project_id, past, future) VALUES (?, ?, ?)'
  ).run(id, '[]', '[]');

  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  res.status(201).json(mapRow(row));
});

router.put('/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare(
    'SELECT id FROM projects WHERE id = ? AND user_id = ?'
  ).get(req.params.id, req.user.userId);

  if (!existing) return res.status(404).json({ error: 'Proyecto no encontrado' });

  const { name, updatedAt, viewMode, tasks } = req.body;
  const sets = [];
  const vals = [];

  if (name !== undefined) { sets.push('name = ?'); vals.push(name); }
  if (updatedAt !== undefined) { sets.push('updated_at = ?'); vals.push(updatedAt); }
  if (viewMode !== undefined) { sets.push('view_mode = ?'); vals.push(viewMode); }
  if (tasks !== undefined) { sets.push('tasks = ?'); vals.push(JSON.stringify(tasks)); }

  if (sets.length > 0) {
    vals.push(req.params.id);
    db.prepare(`UPDATE projects SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
  }

  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  res.json(mapRow(row));
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  const result = db.prepare(
    'DELETE FROM projects WHERE id = ? AND user_id = ?'
  ).run(req.params.id, req.user.userId);
  if (result.changes === 0) return res.status(404).json({ error: 'Proyecto no encontrado' });
  res.json({ ok: true });
});

router.get('/:id/history', (req, res) => {
  const db = getDb();
  const project = db.prepare(
    'SELECT id FROM projects WHERE id = ? AND user_id = ?'
  ).get(req.params.id, req.user.userId);
  if (!project) return res.status(404).json({ error: 'Proyecto no encontrado' });

  const row = db.prepare('SELECT * FROM history WHERE project_id = ?').get(req.params.id);
  if (!row) return res.json({ past: [], future: [] });
  res.json({ past: JSON.parse(row.past), future: JSON.parse(row.future) });
});

router.put('/:id/history', (req, res) => {
  const db = getDb();
  const project = db.prepare(
    'SELECT id FROM projects WHERE id = ? AND user_id = ?'
  ).get(req.params.id, req.user.userId);
  if (!project) return res.status(404).json({ error: 'Proyecto no encontrado' });

  const { past, future } = req.body;
  db.prepare(
    'INSERT INTO history (project_id, past, future) VALUES (?, ?, ?) ON CONFLICT(project_id) DO UPDATE SET past = excluded.past, future = excluded.future'
  ).run(req.params.id, JSON.stringify(past || []), JSON.stringify(future || []));
  res.json({ ok: true });
});

function mapRow(row) {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    viewMode: row.view_mode,
    tasks: safeJsonParse(row.tasks),
  };
}

function safeJsonParse(str) {
  try { return JSON.parse(str); } catch { return []; }
}

export default router;
