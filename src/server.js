require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  try {
    await sequelize.authenticate();
    console.log('[db] koneksi PostgreSQL berhasil');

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
