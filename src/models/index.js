const sequelize = require('../config/database');
const { Sequelize, DataTypes, Model, Op } = require('sequelize');

/**
 * Registry model. Setiap model didaftarkan di sini agar relasi
 * (asosiasi) dapat didefinisikan terpusat dan mudah ditelusuri.
 */
const db = {
  sequelize,
  Sequelize,
  DataTypes,
  Model,
  Op,
};

module.exports = db;
