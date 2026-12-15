const AppError = require('../utils/AppError');

/**
 * asyncHandler: membungkus fungsi async supaya error yang terjadi
 * otomatis diteruskan ke error handler, tanpa perlu try/catch di setiap controller.
 *
 * Contoh:
 *   router.get('/', asyncHandler(async (req, res) => {...}))
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { asyncHandler, AppError };
