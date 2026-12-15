const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const routes = require('./routes');
const corsOptions = require('./config/cors');
const setupSwagger = require('./config/swagger');
const { generalLimiter } = require('./middlewares/rateLimiter');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');
const { UPLOAD_DIR } = require('./middlewares/upload');

const app = express();

// Supaya alamat IP asli terbaca saat berjalan di belakang proxy (Vercel)
app.set('trust proxy', 1);

// Header keamanan dasar (melindungi dari beberapa serangan umum)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Izin akses dari aplikasi lain
app.use(cors(corsOptions));

// Body parser
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Pembatas jumlah request
app.use(generalLimiter);

// File yang diupload bisa diakses lewat /uploads/nama-file
app.use('/uploads', express.static(UPLOAD_DIR));

// Tampilan web sederhana (frontend) untuk mencoba API lewat browser.
// Hanya file statis; semua data tetap diambil dari endpoint /api.
app.use('/web', express.static(path.join(__dirname, '..', 'public', 'web')));

// Info aplikasi
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'SIPUS API - REST API Perpustakaan Sekolah',
    version: '1.0.0',
    links: {
      web: '/web',
      dokumentasi: '/api-docs',
      openapi: '/api-docs.json',
    },
  });
});

// Semua endpoint API
app.use('/api', routes);

// Dokumentasi API (Swagger UI). Asetnya disalin ke public/api-docs supaya
// tetap terbawa saat di-deploy sebagai function di Vercel.
app.use('/api-docs', express.static(path.join(__dirname, '..', 'public', 'api-docs')));
setupSwagger(app);

// 404 untuk endpoint yang tidak ada
app.use(notFoundHandler);

// Penanganan error terpusat (harus paling bawah)
app.use(errorHandler);

module.exports = app;
