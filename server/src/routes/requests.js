const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const db = require('../database');
const authMiddleware = require('../middleware/auth');
const { UPLOADS_DIR } = require('../config');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const upload = multer({
  dest: UPLOADS_DIR,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Apenas imagens são permitidas.'));
  },
});

// Converte row SQLite → objeto JS
function toRequest(row) {
  if (!row) return null;
  return {
    id: row.id,
    clientId: row.client_id,
    clientName: row.client_name,
    clientPhone: row.client_phone,
    driverId: row.driver_id,
    driverName: row.driver_name,
    driverPhone: row.driver_phone,
    driverVehicleModel: row.driver_vehicle_model,
    driverVehiclePlate: row.driver_vehicle_plate,
    driverLocation: row.driver_loc_lat != null
      ? { latitude: row.driver_loc_lat, longitude: row.driver_loc_lng }
      : null,
    status: row.status,
    clientLocation: { latitude: row.client_loc_lat, longitude: row.client_loc_lng },
    clientAddress: row.client_address,
    destinationAddress: row.destination_address,
    vehiclePhoto: row.vehicle_photo,
    vehicleModel: row.vehicle_model,
    vehiclePlate: row.vehicle_plate,
    problemDescription: row.problem_description,
    serviceType: row.service_type,
    estimatedValue: row.estimated_value,
    completionPhoto: row.completion_photo,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
  };
}

// POST /api/requests — criar solicitação
router.post('/', authMiddleware, upload.single('vehiclePhoto'), (req, res) => {
  const {
    clientLocation, clientAddress, destinationAddress,
    vehicleModel, vehiclePlate, problemDescription, serviceType,
  } = req.body;

  if (!clientLocation) return res.status(400).json({ error: 'Localização do cliente é obrigatória.' });

  const loc = typeof clientLocation === 'string' ? JSON.parse(clientLocation) : clientLocation;
  const client = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const id = uuidv4();
  const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

  db.prepare(`
    INSERT INTO requests
      (id, client_id, client_name, client_phone, client_loc_lat, client_loc_lng,
       client_address, destination_address, vehicle_model, vehicle_plate,
       problem_description, service_type, vehicle_photo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, req.user.id, client.name, client.phone,
    loc.latitude, loc.longitude,
    clientAddress || '', destinationAddress || '',
    vehicleModel || '', vehiclePlate || '',
    problemDescription || '',
    serviceType || 'Guincho Plataforma',
    photoUrl,
  );

  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
  const request = toRequest(row);

  // Emite evento socket para todos os guincheiros online
  req.app.get('io').emit('new-request', request);

  res.status(201).json(request);
});

// GET /api/requests/active — solicitação ativa do usuário logado
router.get('/active', authMiddleware, (req, res) => {
  const activeStatuses = ['waiting', 'accepted', 'on_way', 'arrived'];
  let row = null;
  const isDriver = req.user.role === 'driver';

  for (const status of activeStatuses) {
    row = isDriver
      ? db.prepare('SELECT * FROM requests WHERE driver_id = ? AND status = ?').get(req.user.id, status)
      : db.prepare('SELECT * FROM requests WHERE client_id = ? AND status = ?').get(req.user.id, status);
    if (row) break;
  }

  res.json(row ? toRequest(row) : null);
});

// GET /api/requests/waiting — lista solicitações aguardando (para guincheiros)
router.get('/waiting', authMiddleware, (req, res) => {
  if (req.user.role !== 'driver') return res.status(403).json({ error: 'Acesso negado.' });
  const rows = db.prepare(
    "SELECT * FROM requests WHERE status = 'waiting' ORDER BY created_at DESC"
  ).all();
  res.json(rows.map(toRequest));
});

// GET /api/requests/history — histórico do usuário logado
router.get('/history', authMiddleware, (req, res) => {
  const isDriver = req.user.role === 'driver';
  const rows = isDriver
    ? db.prepare("SELECT * FROM requests WHERE driver_id = ? AND status IN ('completed','cancelled') ORDER BY created_at DESC").all(req.user.id)
    : db.prepare("SELECT * FROM requests WHERE client_id = ? ORDER BY created_at DESC").all(req.user.id);
  res.json(rows.map(toRequest));
});

// GET /api/requests/:id — buscar por ID
router.get('/:id', authMiddleware, (req, res) => {
  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Solicitação não encontrada.' });
  res.json(toRequest(row));
});

// PATCH /api/requests/:id/accept — guincheiro aceita
router.patch('/:id/accept', authMiddleware, (req, res) => {
  if (req.user.role !== 'driver') return res.status(403).json({ error: 'Acesso negado.' });

  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Não encontrada.' });
  if (row.status !== 'waiting') return res.status(409).json({ error: 'Já aceita por outro guincheiro.' });

  const driver = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const { latitude, longitude } = req.body;

  db.prepare(`
    UPDATE requests SET
      status = 'accepted', driver_id = ?, driver_name = ?, driver_phone = ?,
      driver_vehicle_model = ?, driver_vehicle_plate = ?,
      driver_loc_lat = ?, driver_loc_lng = ?, updated_at = unixepoch()
    WHERE id = ?
  `).run(
    driver.id, driver.name, driver.phone,
    driver.vehicle_model, driver.vehicle_plate,
    latitude || null, longitude || null,
    req.params.id,
  );
  db.prepare("UPDATE users SET status = 'busy' WHERE id = ?").run(req.user.id);

  const updated = toRequest(db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id));
  req.app.get('io').to(req.params.id).emit('request-updated', updated);
  res.json(updated);
});

// PATCH /api/requests/:id/status — atualiza status
router.patch('/:id/status', authMiddleware, (req, res) => {
  const { status } = req.body;
  const allowed = ['on_way', 'arrived', 'cancelled'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Status inválido.' });

  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Não encontrada.' });

  db.prepare('UPDATE requests SET status = ?, updated_at = unixepoch() WHERE id = ?')
    .run(status, req.params.id);

  if (status === 'cancelled' && row.driver_id) {
    db.prepare("UPDATE users SET status = 'available' WHERE id = ?").run(row.driver_id);
  }

  const updated = toRequest(db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id));
  req.app.get('io').to(req.params.id).emit('request-updated', updated);
  res.json(updated);
});

// PATCH /api/requests/:id/complete — guincheiro finaliza
router.patch('/:id/complete', authMiddleware, upload.single('completionPhoto'), (req, res) => {
  if (req.user.role !== 'driver') return res.status(403).json({ error: 'Acesso negado.' });

  const { estimatedValue } = req.body;
  const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const value = parseFloat(estimatedValue) || 0;

  db.prepare(`
    UPDATE requests SET
      status = 'completed', estimated_value = ?, completion_photo = ?,
      completed_at = unixepoch(), updated_at = unixepoch()
    WHERE id = ?
  `).run(value, photoUrl, req.params.id);

  const driverRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  db.prepare(`
    UPDATE users SET
      status = 'available',
      total_services = total_services + 1,
      earnings = earnings + ?
    WHERE id = ?
  `).run(value, req.user.id);

  const updated = toRequest(db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id));
  req.app.get('io').to(req.params.id).emit('request-updated', updated);
  res.json(updated);
});

// PATCH /api/requests/:id/driver-location — atualiza localização do guincheiro em tempo real
router.patch('/:id/driver-location', authMiddleware, (req, res) => {
  const { latitude, longitude } = req.body;
  if (latitude == null || longitude == null) return res.status(400).json({ error: 'Lat/lng obrigatórios.' });

  db.prepare('UPDATE requests SET driver_loc_lat = ?, driver_loc_lng = ? WHERE id = ?')
    .run(latitude, longitude, req.params.id);

  req.app.get('io').to(req.params.id).emit('driver-location', { latitude, longitude });
  res.json({ ok: true });
});

// POST /api/requests/:id/rating — cliente avalia
router.post('/:id/rating', authMiddleware, (req, res) => {
  const { rating, comment, tags } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Nota inválida (1-5).' });

  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!row || !row.driver_id) return res.status(404).json({ error: 'Solicitação ou guincheiro não encontrado.' });

  const id = uuidv4();
  db.prepare(`
    INSERT INTO ratings (id, request_id, client_id, driver_id, rating, comment, tags)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.params.id, req.user.id, row.driver_id, rating, comment || '', JSON.stringify(tags || []));

  const driver = db.prepare('SELECT * FROM users WHERE id = ?').get(row.driver_id);
  const newTotal = driver.total_ratings + 1;
  const newRating = (driver.rating * driver.total_ratings + rating) / newTotal;
  db.prepare('UPDATE users SET rating = ?, total_ratings = ? WHERE id = ?')
    .run(Math.round(newRating * 10) / 10, newTotal, row.driver_id);

  res.status(201).json({ ok: true });
});

module.exports = router;
