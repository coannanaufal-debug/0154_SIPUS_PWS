const sequelize = require('../config/database');
const { Sequelize, DataTypes, Model, Op } = require('sequelize');

const User = require('./user');
const Author = require('./author');
const Category = require('./category');
const Book = require('./book');
const Loan = require('./loan');
const Fine = require('./fine');
const Review = require('./review');
const Reservation = require('./reservation');

/**
 * Relasi antar tabel (asosiasi Sequelize).
 *
 * Author      1 -- N  Book
 * Category    1 -- N  Book
 * User        1 -- N  Loan       (sebagai peminjam)
 * User        1 -- N  Loan       (sebagai petugas)
 * Book        1 -- N  Loan
 * Loan        1 -- 1  Fine
 * User        1 -- N  Fine
 * User        1 -- N  Review
 * Book        1 -- N  Review
 * User        1 -- N  Reservation
 * Book        1 -- N  Reservation
 */

// Penulis & kategori memiliki banyak buku
Author.hasMany(Book, { foreignKey: 'author_id', as: 'books' });
Book.belongsTo(Author, { foreignKey: 'author_id', as: 'author' });

Category.hasMany(Book, { foreignKey: 'category_id', as: 'books' });
Book.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });

// Peminjaman: buku & siswa
Book.hasMany(Loan, { foreignKey: 'book_id', as: 'loans' });
Loan.belongsTo(Book, { foreignKey: 'book_id', as: 'book' });

User.hasMany(Loan, { foreignKey: 'user_id', as: 'loans' });
Loan.belongsTo(User, { foreignKey: 'user_id', as: 'member' });

// Petugas yang memproses peminjaman
User.hasMany(Loan, { foreignKey: 'officer_id', as: 'processed_loans' });
Loan.belongsTo(User, { foreignKey: 'officer_id', as: 'officer' });

// Denda: satu peminjaman punya satu denda
Loan.hasOne(Fine, { foreignKey: 'loan_id', as: 'fine' });
Fine.belongsTo(Loan, { foreignKey: 'loan_id', as: 'loan' });

User.hasMany(Fine, { foreignKey: 'user_id', as: 'fines' });
Fine.belongsTo(User, { foreignKey: 'user_id', as: 'member' });

// Ulasan buku
User.hasMany(Review, { foreignKey: 'user_id', as: 'reviews' });
Review.belongsTo(User, { foreignKey: 'user_id', as: 'member' });

Book.hasMany(Review, { foreignKey: 'book_id', as: 'reviews' });
Review.belongsTo(Book, { foreignKey: 'book_id', as: 'book' });

// Antrean peminjaman
User.hasMany(Reservation, { foreignKey: 'user_id', as: 'reservations' });
Reservation.belongsTo(User, { foreignKey: 'user_id', as: 'member' });

Book.hasMany(Reservation, { foreignKey: 'book_id', as: 'reservations' });
Reservation.belongsTo(Book, { foreignKey: 'book_id', as: 'book' });

const db = {
  sequelize,
  Sequelize,
  DataTypes,
  Model,
  Op,
  User,
  Author,
  Category,
  Book,
  Loan,
  Fine,
  Review,
  Reservation,
};

module.exports = db;
