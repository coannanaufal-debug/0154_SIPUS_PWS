const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Model Category (kategori / rak buku).
 */
class Category extends Model {}

Category.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(80),
      allowNull: false,
      unique: { msg: 'Nama kategori sudah ada' },
      validate: {
        notEmpty: { msg: 'Nama kategori tidak boleh kosong' },
      },
    },
    slug: {
      type: DataTypes.STRING(90),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Category',
    tableName: 'categories',
  }
);

module.exports = Category;
