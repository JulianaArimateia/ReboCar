const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, phone, password, role, cnh, vehicleModel, vehiclePlate } = req.body;

  if (!name || !email || !phone || !password || !role) {
    return res.status(400).json({ error: 'Campos obrigatórios faltando.' });
  }
  if (!['client', 'driver'].includes(role)) {
    return res.status(400).json({ error: 'Papel inválido.' });
  }
  if (role === 'driver' && (!cnh || !vehicleModel || !vehiclePlate)) {
    return res.status(400).json({ error: 'Dados do guincheiro incompletos.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'E-mail já cadastrado.' });
  }

  const hash = await bcrypt.hash(password, 10);
  const id = uuidv4();

  db.prepare(`
    INSERT INTO users (id, name, email, password, phone, role, cnh, vehicle_model, vehicle_plate)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, email.toLowerCase(), hash, phone, role, cnh || null, vehicleModel || null, vehiclePlate || null);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

  res.status(201).json({ token, user: sanitize(user) });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  }

  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  res.json({ token, user: sanitize(user) });
});

function sanitize(user) {
  const { password, ...safe } = user;
  return {
    ...safe,
    location: user.loc_lat != null ? { latitude: user.loc_lat, longitude: user.loc_lng } : null,
  };
}

module.exports = router;
