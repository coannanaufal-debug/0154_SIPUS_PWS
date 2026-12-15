const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Model Reservation (antrean pinjam saat stok buku habis).
 */
class Reservation extends Model {}

Reservation.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    book_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    queue_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    status: {
      type: DataTypes.ENUM('waiting', 'ready', 'fulfilled', 'cancelled'),
      allowNull: false,
      defaultValue: 'waiting',
    },
    reserved_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Reservation',
    tableName: 'reservations',
    indexes: [{ fields: ['book_id', 'status'] }, { fields: ['user_id'] }],
  }
);

module.exports = Reservation;
