const { body, param, query } = require('express-validator');
const { Room } = require('../models');
const { MAX_AADHAAR_FILES, MAX_SECURITY_RECEIPT_FILES } = require('../config/uploadConfig');

const addTenantRules = [
  body('room_id')
    .notEmpty().withMessage('Room is required')
    .bail()
    .isInt({ gt: 0 }).withMessage('Invalid room selected')
    .bail()
    .custom(async (value) => {
      const room = await Room.findByPk(value);
      if (!room) throw new Error('Selected room does not exist');
      return true;
    }),

  body('name')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters')
    .matches(/^[A-Za-z\s.'-]+$/).withMessage('Name can only contain letters and spaces'),

  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),

  body('email')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail().withMessage('Enter a valid email address')
    .isLength({ max: 100 }).withMessage('Email must be 100 characters or fewer'),

  body('id_proof_number')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 50 }).withMessage('ID proof number must be 50 characters or fewer'),

  body('address')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 }).withMessage('Address must be 500 characters or fewer'),

  body('move_in_date')
    .notEmpty().withMessage('Move-in date is required')
    .isISO8601().withMessage('Move-in date must be a valid date')
    .toDate(),

  body('initial_meter_reading')
    .notEmpty().withMessage('Starting meter reading is required')
    .bail()
    .isFloat({ min: 0 }).withMessage('Starting meter reading must be 0 or a positive number'),

  // File-shape checks (type/size are already enforced by multer's fileFilter/limits;
  // this covers the "how many of each" rule that multer's per-field maxCount also
  // enforces, surfaced here as a friendly, field-attributed message)
  body().custom((_, { req }) => {
    const files = req.files || {};
    const aadhaarCount = (files.aadhaar || []).length;
    const receiptCount = (files.security_receipt || []).length;

    if (aadhaarCount > MAX_AADHAAR_FILES) {
      throw new Error(`You can upload at most ${MAX_AADHAAR_FILES} Aadhaar card files`);
    }
    if (receiptCount > MAX_SECURITY_RECEIPT_FILES) {
      throw new Error(`You can upload at most ${MAX_SECURITY_RECEIPT_FILES} security receipt file`);
    }
    return true;
  })
];

const checkoutTenantRules = [
  param('id').isInt({ gt: 0 }).withMessage('Invalid tenant id'),
  body('move_out_date').optional().isISO8601().withMessage('Move-out date must be a valid date')
];

const settlementRules = [
  param('id').isInt({ gt: 0 }).withMessage('Invalid tenant id'),
  query('move_out_date').optional().isISO8601().withMessage('Move-out date must be a valid date')
];

const updateTenantRules = [
  param('id').isInt({ gt: 0 }).withMessage('Invalid tenant id'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters')
    .matches(/^[A-Za-z\s.'-]+$/).withMessage('Name can only contain letters and spaces'),
  body('phone')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),
  body('email')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail().withMessage('Enter a valid email address')
    .isLength({ max: 100 }).withMessage('Email must be 100 characters or fewer'),
  body('id_proof_number')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 50 }).withMessage('ID proof number must be 50 characters or fewer'),
  body('address')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 }).withMessage('Address must be 500 characters or fewer'),
  body('move_in_date').optional().isISO8601().withMessage('Move-in date must be a valid date'),
  body('initial_meter_reading')
    .optional()
    .isFloat({ min: 0 }).withMessage('Starting meter reading must be 0 or a positive number')
];

const addDocumentsRules = [
  param('id').isInt({ gt: 0 }).withMessage('Invalid tenant id')
];

module.exports = { addTenantRules, checkoutTenantRules, addDocumentsRules, updateTenantRules, settlementRules };
