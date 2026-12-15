require('dotenv').config();
const express = require('express');
const path = require('path');

const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');

const app = express();

// Body parser
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// File yang diupload bisa diakses lewat /uploads/nama-file
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Info aplikasi
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'SIPUS API - REST API Perpustakaan Sekolah',
    version: '1.0.0',
  });
});

// Semua endpoint API
app.use('/api', routes);

// 404 untuk endpoint yang tidak ada
app.use(notFoundHandler);

// Penanganan error terpusat (harus paling bawah)
app.use(errorHandler);

module.exports = app;
