const sequelize = require('../config/database');
const { Sequelize, DataTypes, Model, Op } = require('sequelize');

const User = require('./user');

/**
 * Registry model. Semua model didaftarkan di sini supaya relasi
 * antar tabel bisa didefinisikan di satu tempat.
 */
const db = {
  sequelize,
  Sequelize,
  DataTypes,
  Model,
  Op,
  User,
};

module.exports = db;
