const { body, param, query } = require('express-validator');
const { Room } = require('../models');

const addReadingRules = [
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

  body('reading_date')
    .notEmpty().withMessage('Reading date is required')
    .isISO8601().withMessage('Reading date must be a valid date'),

  body('current_reading')
    .notEmpty().withMessage('Current meter reading is required')
    .bail()
    .isFloat({ min: 0 }).withMessage('Current meter reading must be 0 or a positive number')
];

const meterSheetRules = [
  query('month')
    .optional()
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/).withMessage('month must be in YYYY-MM format')
];

const markPaidRules = [param('id').isInt({ gt: 0 }).withMessage('Invalid bill id')];

module.exports = { addReadingRules, meterSheetRules, markPaidRules };
