/**
 * Entry point untuk Vercel (serverless).
 * Vercel memanggil file ini untuk setiap request, jadi aplikasi Express
 * diekspor sebagai handler — bukan dijalankan dengan app.listen().
 *
 * Untuk pengembangan lokal tetap memakai src/server.js (npm run dev).
 */
require('dotenv').config();

const app = require('../src/app');
const { sequelize } = require('../src/models');

let isReady = false;

/**
 * Menyiapkan koneksi database sekali saja per instance function.
 * Sync tidak dijalankan di production; tabel dibuat dari lokal/seed.
 */
async function ensureDatabase() {
  if (isReady) return;
  await sequelize.authenticate();
  isReady = true;
}

module.exports = async (req, res) => {
  try {
    await ensureDatabase();
  } catch (error) {
    console.error('[vercel] gagal terhubung ke database:', error.message);
    return res.status(503).json({
      success: false,
      message: 'Database sedang tidak dapat dihubungi',
    });
  }

  return app(req, res);
};
