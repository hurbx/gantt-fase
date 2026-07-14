import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db.js';
import { generateToken, authMiddleware } from '../middleware/auth.js';

const router = Router();

router.post('/login', (req, res) => {
  const db = getDb();
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
  }

  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username.trim().toLowerCase());
  if (!row) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  if (!bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  const token = generateToken({ id: row.id, username: row.username, role: row.role });

  res.json({
    token,
    user: { id: row.id, username: row.username, role: row.role, createdAt: row.created_at },
  });
});

router.get('/me', authMiddleware, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT id, username, role, created_at FROM users WHERE id = ?').get(req.user.userId);
  if (!row) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json({ id: row.id, username: row.username, role: row.role, createdAt: row.created_at });
});

export default router;
