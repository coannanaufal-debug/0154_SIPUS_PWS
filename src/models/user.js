const { DataTypes, Model } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/database');

/**
 * Model User
 * Menyimpan akun yang bisa masuk ke sistem.
 * Role menentukan hak akses: admin (semua), petugas (kelola buku & peminjaman),
 * siswa (lihat buku, pinjam, beri ulasan).
 */
class User extends Model {
  /** Cek apakah password yang dikirim cocok dengan hash di database */
  async comparePassword(plainPassword) {
    return bcrypt.compare(plainPassword, this.password);
  }

  /** Bentuk data yang aman dikirim ke client (tanpa password & refresh token) */
  toJSON() {
    const values = { ...this.get() };
    delete values.password;
    delete values.refresh_token;
    return values;
  }
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Nama tidak boleh kosong' },
        len: { args: [3, 100], msg: 'Nama harus 3-100 karakter' },
      },
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: { msg: 'Email sudah terdaftar' },
      validate: {
        isEmail: { msg: 'Format email tidak valid' },
      },
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM('admin', 'petugas', 'siswa'),
      allowNull: false,
      defaultValue: 'siswa',
    },
    nisn: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
      comment: 'Nomor Induk Siswa Nasional, dipakai untuk anggota perpustakaan',
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    refresh_token: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    last_login_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    hooks: {
      // Password selalu di-hash sebelum masuk database
      beforeSave: async (user) => {
        if (user.changed('password')) {
          user.password = await bcrypt.hash(user.password, 10);
        }
      },
    },
    defaultScope: {
      attributes: { exclude: ['password', 'refresh_token'] },
    },
    scopes: {
      withPassword: { attributes: { include: ['password'] } },
    },
  }
);

module.exports = User;
