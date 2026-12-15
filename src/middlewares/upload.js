const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

/**
 * Konfigurasi upload file memakai Multer.
 *
 * File disimpan ke folder /uploads di root project dengan nama acak
 * supaya tidak bentrok dan tidak bisa ditebak.
 *
 * Di Vercel (production) folder project tidak bisa ditulisi, jadi file
 * disimpan di folder sementara server (/tmp). File di /tmp bersifat
 * sementara; untuk penyimpanan permanen gunakan Supabase Storage/Cloudinary.
 */

const isServerless = Boolean(process.env.VERCEL);
const UPLOAD_DIR = isServerless
  ? path.join(require('os').tmpdir(), 'sipus-uploads')
  : path.join(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `${unique}${ext}`);
  },
});

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

function imageFileFilter(req, file, cb) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    return cb(new AppError('File harus berupa gambar (jpg, png, atau webp)', 400));
  }
  return cb(null, true);
}

const maxSizeMB = Number(process.env.MAX_FILE_SIZE_MB) || 2;

/** Upload satu gambar cover buku, field name: "cover" */
const uploadCover = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: { fileSize: maxSizeMB * 1024 * 1024 },
}).single('cover');

/** Helper: ubah path file menjadi URL yang bisa diakses publik */
function publicFileUrl(req, filename) {
  if (!filename) return null;
  return `${req.protocol}://${req.get('host')}/uploads/${filename}`;
}

module.exports = { uploadCover, publicFileUrl, UPLOAD_DIR };
