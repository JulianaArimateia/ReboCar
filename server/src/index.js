const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const { PORT, UPLOADS_DIR } = require('./config');
const db = require('./database');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.set('io', io);

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/requests', require('./routes/requests'));

app.get('/health', (req, res) => res.json({ ok: true, time: new Date() }));

io.on('connection', (socket) => {
  console.log('Cliente socket conectado:', socket.id);

  socket.on('join-request', (requestId) => {
    socket.join(requestId);
    console.log(`Socket ${socket.id} entrou na sala ${requestId}`);
  });

  socket.on('disconnect', () => {
    console.log('Socket desconectado:', socket.id);
  });
});

db.initDB()
  .then(() => {
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`\n🚗 ReboCar Server rodando em http://0.0.0.0:${PORT}`);
      console.log(`   Para acesso no celular, use o IP da sua máquina: http://<SEU_IP>:${PORT}\n`);
    });
  })
  .catch((err) => {
    console.error('Erro ao inicializar banco de dados:', err);
    process.exit(1);
  });
