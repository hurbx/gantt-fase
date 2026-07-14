import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getDb } from '../db.js';
import { authMiddleware, adminMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get('/', (_req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT id, username, role, created_at FROM users ORDER BY created_at ASC').all();
  res.json(rows);
});

router.post('/', (req, res) => {
  const db = getDb();
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
  }

  if (password.length < 4) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 4 caracteres' });
  }

  const trimmed = username.trim().toLowerCase();
  if (trimmed.length < 2) {
    return res.status(400).json({ error: 'El usuario debe tener al menos 2 caracteres' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(trimmed);
  if (existing) {
    return res.status(409).json({ error: 'El usuario ya existe' });
  }

  const id = crypto.randomUUID();
  const hash = bcrypt.hashSync(password, 10);
  const now = new Date().toISOString();

  db.prepare(
    'INSERT INTO users (id, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, trimmed, hash, 'user', now);

  res.status(201).json({ id, username: trimmed, role: 'user', created_at: now });
});

router.delete('/:id', (req, res) => {
  const db = getDb();

  if (req.params.id === req.user.userId) {
    return res.status(400).json({ error: 'No puedes eliminarte a ti mismo' });
  }

  const user = db.prepare('SELECT role FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  if (user.role === 'admin') {
    return res.status(400).json({ error: 'No puedes eliminar a otro administrador' });
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

export default router;
