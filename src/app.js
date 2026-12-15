require('dotenv').config();
const express = require('express');

const routes = require('./routes');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'SIPUS API - REST API Perpustakaan Sekolah',
    version: '1.0.0',
  });
});

app.use('/api', routes);

module.exports = app;
