require('dotenv').config();
const path = require('path');

const UPLOAD_ROOT = path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB) || 5;

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

const DOCUMENT_TYPES = {
  AADHAAR: 'aadhaar',
  SECURITY_RECEIPT: 'security_receipt'
};

module.exports = {
  UPLOAD_ROOT,
  MAX_UPLOAD_MB,
  MAX_UPLOAD_BYTES: MAX_UPLOAD_MB * 1024 * 1024,
  ALLOWED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
  DOCUMENT_TYPES,
  MAX_AADHAAR_FILES: 2,
  MAX_SECURITY_RECEIPT_FILES: 1
};
