const router = require('express').Router();
const db = require('../database');
const authMiddleware = require('../middleware/auth');

function sanitize(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return {
    ...safe,
    location: user.loc_lat != null ? { latitude: user.loc_lat, longitude: user.loc_lng } : null,
  };
}

// GET /api/users/me
router.get('/me', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });
  res.json(sanitize(user));
});

// PATCH /api/users/me/status — atualiza online/offline do guincheiro
router.patch('/me/status', authMiddleware, (req, res) => {
  const { status } = req.body;
  if (!['available', 'busy', 'offline'].includes(status)) {
    return res.status(400).json({ error: 'Status inválido.' });
  }
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, req.user.id);
  res.json({ ok: true });
});

// PATCH /api/users/me/location — atualiza localização do guincheiro
router.patch('/me/location', authMiddleware, (req, res) => {
  const { latitude, longitude } = req.body;
  if (latitude == null || longitude == null) {
    return res.status(400).json({ error: 'Latitude e longitude são obrigatórios.' });
  }
  db.prepare('UPDATE users SET loc_lat = ?, loc_lng = ? WHERE id = ?')
    .run(latitude, longitude, req.user.id);
  res.json({ ok: true });
});

// GET /api/users/:id/profile — perfil público de um usuário
router.get('/:id/profile', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });
  res.json(sanitize(user));
});

module.exports = router;
