const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Model Review (ulasan & rating buku).
 * Satu siswa hanya boleh memberi satu ulasan per buku.
 */
class Review extends Model {}

Review.init(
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
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1], msg: 'Rating minimal 1' },
        max: { args: [5], msg: 'Rating maksimal 5' },
      },
    },
    comment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Review',
    tableName: 'reviews',
    indexes: [{ unique: true, fields: ['user_id', 'book_id'] }],
  }
);

module.exports = Review;
