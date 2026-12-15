const AppError = require('../utils/AppError');

/**
 * Middleware authorizeRole
 * Membatasi endpoint hanya untuk role tertentu.
 *
 * Contoh pemakaian:
 *   router.post('/', verifyToken, authorizeRole('admin', 'petugas'), createBook)
 */
function authorizeRole(...allowedRoles) {
  return (req, res, next) => {
    try {
      if (!req.user) {
        throw new AppError('Anda belum terautentikasi', 401);
      }

      if (!allowedRoles.includes(req.user.role)) {
        throw new AppError(
          `Akses ditolak. Endpoint ini hanya untuk: ${allowedRoles.join(', ')}`,
          403
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = authorizeRole;
