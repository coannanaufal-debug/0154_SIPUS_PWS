const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');
const { Book, Author, Category, Review } = require('../models');
const AppError = require('../utils/AppError');
const { success, paginated } = require('../utils/response');
const { getPagination } = require('../utils/helpers');
const { publicFileUrl, UPLOAD_DIR } = require('../middlewares/upload');

/**
 * GET /api/books
 * Menampilkan daftar buku dengan pencarian, filter, dan pagination.
 *
 * Query yang didukung:
 *   ?search=laskar        -> cari di judul dan ISBN
 *   ?category_id=1        -> filter kategori
 *   ?author_id=2          -> filter penulis
 *   ?available=true       -> hanya buku yang stoknya tersedia
 *   ?page=1&limit=10      -> pagination
 *   ?sort=title&order=asc -> pengurutan
 */
async function getBooks(req, res, next) {
  try {
    const { search, category_id, author_id, available, sort = 'created_at', order = 'desc' } =
      req.query;
    const { page, limit, offset } = getPagination(req.query);

    const where = {};

    if (search) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { isbn: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (category_id) where.category_id = category_id;
    if (author_id) where.author_id = author_id;
    if (available === 'true') where.stock_available = { [Op.gt]: 0 };

    // Whitelist kolom sortir agar aman dari SQL injection
    const sortableColumns = ['title', 'publish_year', 'created_at', 'stock_available'];
    const sortColumn = sortableColumns.includes(sort) ? sort : 'created_at';
    const sortOrder = String(order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const { rows, count } = await Book.findAndCountAll({
      where,
      include: [
        { model: Author, as: 'author', attributes: ['id', 'name'] },
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      ],
      order: [[sortColumn, sortOrder]],
      limit,
      offset,
      distinct: true,
    });

    return paginated(
      res,
      rows,
      {
        total: count,
        page,
        limit,
        total_pages: Math.ceil(count / limit) || 0,
      },
      'Daftar buku berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/books/:id
 * Detail satu buku beserta rata-rata rating dan ulasan terbaru.
 */
async function getBookById(req, res, next) {
  try {
    const book = await Book.findByPk(req.params.id, {
      include: [
        { model: Author, as: 'author', attributes: ['id', 'name', 'nationality'] },
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        {
          model: Review,
          as: 'reviews',
          attributes: ['id', 'rating', 'comment', 'created_at'],
          limit: 5,
          order: [['created_at', 'DESC']],
        },
      ],
    });

    if (!book) throw new AppError('Buku tidak ditemukan', 404);

    return success(res, book, 'Detail buku berhasil diambil');
  } catch (error) {
    return next(error);
  }
}

/** POST /api/books — hanya admin & petugas */
async function createBook(req, res, next) {
  try {
    const {
      title,
      isbn,
      author_id,
      category_id,
      publisher,
      publish_year,
      shelf_code,
      synopsis,
      stock_total,
    } = req.body;

    const author = await Author.findByPk(author_id);
    if (!author) throw new AppError('Penulis tidak ditemukan', 404);

    const category = await Category.findByPk(category_id);
    if (!category) throw new AppError('Kategori tidak ditemukan', 404);

    if (isbn) {
      const duplicate = await Book.findOne({ where: { isbn } });
      if (duplicate) throw new AppError('ISBN sudah dipakai buku lain', 409);
    }

    const total = Number.parseInt(stock_total, 10) || 1;

    const book = await Book.create({
      title,
      isbn: isbn || null,
      author_id,
      category_id,
      publisher: publisher || null,
      publish_year: publish_year || null,
      shelf_code: shelf_code || null,
      synopsis: synopsis || null,
      stock_total: total,
      stock_available: total,
    });

    return success(res, book, 'Buku berhasil ditambahkan', 201);
  } catch (error) {
    return next(error);
  }
}

/** PUT /api/books/:id — hanya admin & petugas */
async function updateBook(req, res, next) {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) throw new AppError('Buku tidak ditemukan', 404);

    const {
      title,
      isbn,
      author_id,
      category_id,
      publisher,
      publish_year,
      shelf_code,
      synopsis,
      stock_total,
      is_active,
    } = req.body;

    if (isbn && isbn !== book.isbn) {
      const duplicate = await Book.findOne({ where: { isbn } });
      if (duplicate) throw new AppError('ISBN sudah dipakai buku lain', 409);
    }

    if (author_id) {
      const author = await Author.findByPk(author_id);
      if (!author) throw new AppError('Penulis tidak ditemukan', 404);
    }

    if (category_id) {
      const category = await Category.findByPk(category_id);
      if (!category) throw new AppError('Kategori tidak ditemukan', 404);
    }

    // Stok tidak boleh lebih kecil dari jumlah buku yang sedang dipinjam
    let stockAvailable = book.stock_available;
    if (stock_total !== undefined) {
      const newTotal = Number.parseInt(stock_total, 10);
      const borrowed = book.stock_total - book.stock_available;
      if (newTotal < borrowed) {
        throw new AppError(
          `Stok total tidak boleh kurang dari ${borrowed} karena buku sedang dipinjam`,
          422
        );
      }
      stockAvailable = newTotal - borrowed;
    }

    await book.update({
      title: title ?? book.title,
      isbn: isbn ?? book.isbn,
      author_id: author_id ?? book.author_id,
      category_id: category_id ?? book.category_id,
      publisher: publisher ?? book.publisher,
      publish_year: publish_year ?? book.publish_year,
      shelf_code: shelf_code ?? book.shelf_code,
      synopsis: synopsis ?? book.synopsis,
      stock_total: stock_total !== undefined ? Number.parseInt(stock_total, 10) : book.stock_total,
      stock_available: stockAvailable,
      is_active: is_active ?? book.is_active,
    });

    return success(res, book, 'Data buku berhasil diperbarui');
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/books/:id — hanya admin
 * Buku yang sedang dipinjam tidak boleh dihapus.
 */
async function deleteBook(req, res, next) {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) throw new AppError('Buku tidak ditemukan', 404);

    const borrowed = book.stock_total - book.stock_available;
    if (borrowed > 0) {
      throw new AppError('Buku tidak bisa dihapus karena masih ada yang meminjam', 409);
    }

    await book.destroy();
    return success(res, null, 'Buku berhasil dihapus');
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/books/:id/cover — hanya admin & petugas
 * Mengunggah gambar cover buku (multipart/form-data, field "cover").
 */
async function uploadBookCover(req, res, next) {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) throw new AppError('Buku tidak ditemukan', 404);

    if (!req.file) throw new AppError('File cover wajib diunggah', 400);

    // Hapus file cover lama supaya tidak menumpuk di storage
    if (book.cover_path) {
      const oldPath = path.join(UPLOAD_DIR, path.basename(book.cover_path));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    await book.update({ cover_path: `/uploads/${req.file.filename}` });

    return success(
      res,
      {
        id: book.id,
        title: book.title,
        cover_path: book.cover_path,
        cover_url: publicFileUrl(req, req.file.filename),
        size: req.file.size,
        mimetype: req.file.mimetype,
      },
      'Cover buku berhasil diunggah'
    );
  } catch (error) {
    return next(error);
  }
}

module.exports = { getBooks, getBookById, createBook, updateBook, deleteBook, uploadBookCover };
