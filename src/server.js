require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');
const { testConnection } = require('./config/testConnection');

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  try {
    await testConnection();
    console.log('[db] koneksi PostgreSQL berhasil');

    // alter: false -> tabel dibuat bila belum ada, tapi tidak diubah paksa.
    // Perubahan struktur tabel dilakukan lewat seeder/migration manual agar
    // data yang sudah ada tidak berisiko rusak.
    await sequelize.sync({ alter: false });

    app.listen(PORT, () => {
      console.log(`[server] SIPUS API berjalan di http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[server] gagal menjalankan aplikasi:', error.message);
    process.exit(1);
  }
}

bootstrap();
