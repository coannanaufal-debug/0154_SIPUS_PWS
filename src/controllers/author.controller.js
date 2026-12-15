const { Op } = require('sequelize');
const { Author, Book } = require('../models');
const AppError = require('../utils/AppError');
const { success, paginated } = require('../utils/response');
const { getPagination } = require('../utils/helpers');

/** GET /api/authors — daftar penulis + pencarian nama */
async function getAuthors(req, res, next) {
  try {
    const { search } = req.query;
    const { page, limit, offset } = getPagination(req.query);

    const where = {};
    if (search) {
      where.name = { [Op.iLike]: `%${search}%` };
    }

    const { rows, count } = await Author.findAndCountAll({
      where,
      include: [{ model: Book, as: 'books', attributes: ['id'] }],
      order: [['name', 'ASC']],
      limit,
      offset,
      distinct: true,
    });

    const data = rows.map((author) => ({
      ...author.toJSON(),
      total_books: author.books.length,
      books: undefined,
    }));

    return paginated(
      res,
      data,
      { total: count, page, limit, total_pages: Math.ceil(count / limit) || 0 },
      'Daftar penulis berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/** GET /api/authors/:id — detail penulis + daftar bukunya */
async function getAuthorById(req, res, next) {
  try {
    const author = await Author.findByPk(req.params.id, {
      include: [{ model: Book, as: 'books', attributes: ['id', 'title', 'publish_year'] }],
    });

    if (!author) throw new AppError('Penulis tidak ditemukan', 404);

    return success(res, author, 'Detail penulis berhasil diambil');
  } catch (error) {
    return next(error);
  }
}

/** POST /api/authors */
async function createAuthor(req, res, next) {
  try {
    const { name, nationality, birth_year, bio } = req.body;

    const author = await Author.create({
      name,
      nationality: nationality || null,
      birth_year: birth_year || null,
      bio: bio || null,
    });

    return success(res, author, 'Penulis berhasil ditambahkan', 201);
  } catch (error) {
    return next(error);
  }
}

/** PUT /api/authors/:id */
async function updateAuthor(req, res, next) {
  try {
    const author = await Author.findByPk(req.params.id);
    if (!author) throw new AppError('Penulis tidak ditemukan', 404);

    const { name, nationality, birth_year, bio } = req.body;

    await author.update({
      name: name ?? author.name,
      nationality: nationality ?? author.nationality,
      birth_year: birth_year ?? author.birth_year,
      bio: bio ?? author.bio,
    });

    return success(res, author, 'Data penulis berhasil diperbarui');
  } catch (error) {
    return next(error);
  }
}

/** DELETE /api/authors/:id — gagal kalau penulis masih punya buku */
async function deleteAuthor(req, res, next) {
  try {
    const author = await Author.findByPk(req.params.id);
    if (!author) throw new AppError('Penulis tidak ditemukan', 404);

    const totalBooks = await Book.count({ where: { author_id: author.id } });
    if (totalBooks > 0) {
      throw new AppError(
        `Penulis tidak bisa dihapus karena masih memiliki ${totalBooks} buku`,
        409
      );
    }

    await author.destroy();
    return success(res, null, 'Penulis berhasil dihapus');
  } catch (error) {
    return next(error);
  }
}

module.exports = { getAuthors, getAuthorById, createAuthor, updateAuthor, deleteAuthor };
