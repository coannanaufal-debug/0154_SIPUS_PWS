const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Model Author (penulis / pengarang buku).
 */
class Author extends Model {}

Author.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Nama penulis tidak boleh kosong' },
        len: { args: [2, 120], msg: 'Nama penulis harus 2-120 karakter' },
      },
    },
    nationality: {
      type: DataTypes.STRING(80),
      allowNull: true,
    },
    birth_year: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: { args: [1000], msg: 'Tahun lahir tidak valid' },
        max: { args: [2100], msg: 'Tahun lahir tidak valid' },
      },
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Author',
    tableName: 'authors',
    indexes: [{ fields: ['name'] }],
  }
);

module.exports = Author;
