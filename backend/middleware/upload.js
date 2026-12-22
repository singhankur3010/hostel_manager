const multer = require('multer');
const {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_MB,
  ALLOWED_MIME_TYPES,
  MAX_AADHAAR_FILES,
  MAX_SECURITY_RECEIPT_FILES
} = require('../config/uploadConfig');

// Files are held in memory just long enough for the controller to validate the
// request and persist them to disk under a path keyed by the tenant's own id -
// that keeps upload handling and "where do these live" storage logic decoupled.
const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
    return;
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: MAX_AADHAAR_FILES + MAX_SECURITY_RECEIPT_FILES
  }
});

// Field-level shape shared by tenant create & document-add routes
const tenantDocumentFields = upload.fields([
  { name: 'aadhaar', maxCount: MAX_AADHAAR_FILES },
  { name: 'security_receipt', maxCount: MAX_SECURITY_RECEIPT_FILES }
]);

// Translates multer's low-level errors into messages a form can display
function handleUploadErrors(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: `Each file must be ${MAX_UPLOAD_MB}MB or smaller.`
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unsupported file type. Only PDF, JPG, JPEG and PNG files are allowed.'
      });
    }
    return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
  }
  if (err) return next(err);
  next();
}

module.exports = { tenantDocumentFields, handleUploadErrors };
