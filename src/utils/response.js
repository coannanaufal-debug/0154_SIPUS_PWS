/**
 * Format response sukses yang seragam di seluruh endpoint.
 * Contoh: { success: true, message: '...', data: {...} }
 */
function success(res, data = null, message = 'Berhasil', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

/**
 * Format response daftar data + info pagination.
 */
function paginated(res, rows, pagination, message = 'Berhasil') {
  return res.status(200).json({
    success: true,
    message,
    data: rows,
    pagination,
  });
}

module.exports = { success, paginated };
