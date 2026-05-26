module.exports = {
  PORT: process.env.PORT || 3000,
  JWT_SECRET: process.env.JWT_SECRET || 'rebocar_secret_key_mude_em_producao',
  JWT_EXPIRES_IN: '30d',
  UPLOADS_DIR: require('path').join(__dirname, '..', 'uploads'),
};
