const sequelize = require('../config/database');

/**
 * Memastikan database benar-benar dapat dijangkau sebelum server menerima request.
 * Dipakai saat bootstrap aplikasi dan saat deployment (health check).
 */
async function testConnection() {
  await sequelize.authenticate();
  return true;
}

module.exports = { testConnection };
