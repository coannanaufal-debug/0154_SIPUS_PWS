const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

const LOAN_DAYS = 7;
const FINE_PER_DAY = 1000;

/**
 * Nomor hari dari sebuah tanggal (tanpa jam) supaya perbandingan tanggal
 * tidak terpengaruh jam server. Contoh: '2026-12-22' dan 22 Des 2026 dianggap sama.
 */
function dayNumber(value) {
  if (typeof value === 'string') {
    const [tahun, bulan, tanggal] = value.slice(0, 10).split('-').map(Number);
    return Date.UTC(tahun, bulan - 1, tanggal) / 86400000;
  }
  const date = new Date(value);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

/**
 * Model Loan (transaksi peminjaman buku).
 * Satu baris = satu kali pinjam. Status berubah saat buku dikembalikan.
 */
class Loan extends Model {
  /** Apakah peminjaman sudah melewati tanggal jatuh tempo? */
  get isOverdue() {
    if (this.status === 'returned') return false;
    return dayNumber(new Date()) > dayNumber(this.due_date);
  }

  /** Jumlah hari keterlambatan (0 kalau belum lewat) */
  get overdueDays() {
    const diff = dayNumber(new Date()) - dayNumber(this.due_date);
    return diff > 0 ? diff : 0;
  }
}

Loan.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: 'Siswa yang meminjam',
    },
    book_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    officer_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Petugas yang memproses peminjaman',
    },
    loan_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    due_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    return_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM('borrowed', 'returned', 'overdue', 'lost'),
      allowNull: false,
      defaultValue: 'borrowed',
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Loan',
    tableName: 'loans',
    indexes: [{ fields: ['user_id'] }, { fields: ['book_id'] }, { fields: ['status'] }],
  }
);

Loan.LOAN_DAYS = LOAN_DAYS;
Loan.FINE_PER_DAY = FINE_PER_DAY;

module.exports = Loan;
