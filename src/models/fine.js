const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Model Fine (denda keterlambatan pengembalian).
 * Satu peminjaman bisa punya satu denda.
 */
class Fine extends Model {
  get remainingAmount() {
    return Math.max(0, this.amount - this.paid_amount);
  }
}

Fine.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    loan_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: 'Siswa yang wajib membayar',
    },
    days_late: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: { args: [0], msg: 'Hari keterlambatan tidak boleh negatif' },
      },
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: { args: [0], msg: 'Nominal denda tidak boleh negatif' },
      },
    },
    paid_amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM('unpaid', 'partial', 'paid'),
      allowNull: false,
      defaultValue: 'unpaid',
    },
    paid_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Fine',
    tableName: 'fines',
    indexes: [{ fields: ['user_id'] }, { fields: ['status'] }],
  }
);

module.exports = Fine;
