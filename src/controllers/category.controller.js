const { Op } = require('sequelize');
const { Category, Book } = require('../models');
const AppError = require('../utils/AppError');
const { success, paginated } = require('../utils/response');
const { getPagination, slugify } = require('../utils/helpers');

/** GET /api/categories — daftar kategori + pencarian nama */
async function getCategories(req, res, next) {
  try {
    const { search } = req.query;
    const { page, limit, offset } = getPagination(req.query, 20);

    const where = {};
    if (search) {
      where.name = { [Op.iLike]: `%${search}%` };
    }

    const { rows, count } = await Category.findAndCountAll({
      where,
      include: [{ model: Book, as: 'books', attributes: ['id'] }],
      order: [['name', 'ASC']],
      limit,
      offset,
      distinct: true,
    });

    const data = rows.map((category) => ({
      ...category.toJSON(),
      total_books: category.books.length,
      books: undefined,
    }));

    return paginated(
      res,
      data,
      { total: count, page, limit, total_pages: Math.ceil(count / limit) || 0 },
      'Daftar kategori berhasil diambil'
    );
  } catch (error) {
    return next(error);
  }
}

/** GET /api/categories/:id */
async function getCategoryById(req, res, next) {
  try {
    const category = await Category.findByPk(req.params.id, {
      include: [{ model: Book, as: 'books', attributes: ['id', 'title'] }],
    });

    if (!category) throw new AppError('Kategori tidak ditemukan', 404);

    return success(res, category, 'Detail kategori berhasil diambil');
  } catch (error) {
    return next(error);
  }
}

/** POST /api/categories */
async function createCategory(req, res, next) {
  try {
    const { name, description } = req.body;

    const existing = await Category.findOne({ where: { name } });
    if (existing) throw new AppError('Nama kategori sudah ada', 409);

    const category = await Category.create({
      name,
      slug: slugify(name),
      description: description || null,
    });

    return success(res, category, 'Kategori berhasil ditambahkan', 201);
  } catch (error) {
    return next(error);
  }
}

/** PUT /api/categories/:id */
async function updateCategory(req, res, next) {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) throw new AppError('Kategori tidak ditemukan', 404);

    const { name, description } = req.body;

    if (name && name !== category.name) {
      const existing = await Category.findOne({ where: { name } });
      if (existing) throw new AppError('Nama kategori sudah ada', 409);
    }

    await category.update({
      name: name ?? category.name,
      slug: name ? slugify(name) : category.slug,
      description: description ?? category.description,
    });

    return success(res, category, 'Data kategori berhasil diperbarui');
  } catch (error) {
    return next(error);
  }
}

/** DELETE /api/categories/:id — gagal kalau masih dipakai buku */
async function deleteCategory(req, res, next) {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) throw new AppError('Kategori tidak ditemukan', 404);

    const totalBooks = await Book.count({ where: { category_id: category.id } });
    if (totalBooks > 0) {
      throw new AppError(
        `Kategori tidak bisa dihapus karena masih dipakai ${totalBooks} buku`,
        409
      );
    }

    await category.destroy();
    return success(res, null, 'Kategori berhasil dihapus');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
