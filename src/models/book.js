const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Model Book (buku koleksi perpustakaan).
 * stock_total     = jumlah seluruh salinan yang dimiliki
 * stock_available = salinan yang sedang ada di rak (bisa dipinjam)
 */
class Book extends Model {
  get isAvailable() {
    return this.stock_available > 0;
  }
}

Book.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Judul buku tidak boleh kosong' },
        len: { args: [1, 200], msg: 'Judul maksimal 200 karakter' },
      },
    },
    isbn: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: { msg: 'ISBN sudah dipakai buku lain' },
    },
    author_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    publisher: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    publish_year: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: { args: [1000], msg: 'Tahun terbit tidak valid' },
        max: { args: [2100], msg: 'Tahun terbit tidak valid' },
      },
    },
    shelf_code: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: 'Kode rak tempat buku disimpan',
    },
    synopsis: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    stock_total: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: { args: [0], msg: 'Stok tidak boleh negatif' },
      },
    },
    stock_available: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: { args: [0], msg: 'Stok tersedia tidak boleh negatif' },
      },
    },
    cover_path: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'Path file cover yang diupload lewat Multer',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    modelName: 'Book',
    tableName: 'books',
    indexes: [{ fields: ['title'] }, { fields: ['isbn'] }, { fields: ['category_id'] }],
  }
);

module.exports = Book;
