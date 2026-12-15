const sequelize = require('../config/database');
const { Sequelize, DataTypes, Model } = require('sequelize');

const db = { sequelize, Sequelize, DataTypes, Model };

module.exports = db;
