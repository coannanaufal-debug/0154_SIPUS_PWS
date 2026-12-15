/**
 * Membaca ?page=&limit= dari query string dengan nilai aman.
 * page minimal 1, limit 1-100. Mengembalikan { page, limit, offset }.
 */
function getPagination(query, defaultLimit = 10, maxLimit = 100) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

/** Ubah "Judul Buku" menjadi "judul-buku" untuk slug */
function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

module.exports = { getPagination, slugify };
