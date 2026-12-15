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

    // Di Vercel, res adalah response Node biasa (belum diolah Express),
    // jadi dipakai cara standar Node agar tidak error.
    if (typeof res.status === 'function') {
      return res.status(503).json({
        success: false,
        message: 'Database sedang tidak dapat dihubungi',
      });
    }

    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(
      JSON.stringify({
        success: false,
        message: 'Database sedang tidak dapat dihubungi',
      })
    );
  }

  return app(req, res);
};
