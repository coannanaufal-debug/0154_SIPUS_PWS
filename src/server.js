require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');
const { testConnection } = require('./config/testConnection');

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  try {
    await testConnection();
    console.log('[db] koneksi PostgreSQL berhasil');

    // alter: false -> perubahan schema dilakukan lewat migration/seed manual,
    // bukan otomatis saat production.
    await sequelize.sync({ alter: process.env.NODE_ENV === 'development' });

    app.listen(PORT, () => {
      console.log(`[server] SIPUS API berjalan di http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[server] gagal menjalankan aplikasi:', error.message);
    process.exit(1);
  }
}

bootstrap();
