const { Sequelize } = require('sequelize');
// Dimuat langsung supaya Vercel ikut membawa paket pg ke serverless.
// Sequelize biasanya memuat pg secara dinamis, cara itu tidak terbaca Vercel.
const pg = require('pg');

/**
 * Satu instance Sequelize dipakai bersama seluruh aplikasi.
 * Konfigurasi diambil dari environment variable (.env) agar kredensial
 * tidak pernah masuk ke source code / repository.
 */
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    dialect: 'postgres',
    dialectModule: pg,
    logging: process.env.NODE_ENV === 'development' ? (msg) => console.log(`[sql] ${msg}`) : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    // Supabase / layanan cloud PostgreSQL mewajibkan SSL.
    // Bisa dipaksa lewat DB_SSL=true atau dimatikan lewat DB_SSL=false.
    dialectOptions:
      process.env.DB_SSL === 'true' || (process.env.NODE_ENV === 'production' && process.env.DB_SSL !== 'false')
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : {},
    define: {
      underscored: true,
      timestamps: true,
    },
  }
);

module.exports = sequelize;
