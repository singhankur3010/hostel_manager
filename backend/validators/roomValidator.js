const { body, param } = require('express-validator');
const { Room } = require('../models');

const roomNumberRule = body('room_number')
  .trim()
  .notEmpty().withMessage('Room number is required')
  .isLength({ min: 1, max: 10 }).withMessage('Room number must be 10 characters or fewer')
  .matches(/^[A-Za-z0-9-]+$/).withMessage('Room number can only contain letters, numbers and hyphens');

const floorRule = body('floor')
  .trim()
  .notEmpty().withMessage('Floor is required')
  .isLength({ max: 30 }).withMessage('Floor name must be 30 characters or fewer');

const rentRule = body('rent')
  .notEmpty().withMessage('Rent is required')
  .bail()
  .isFloat({ gt: 0 }).withMessage('Rent must be a number greater than 0');

const rateRule = body('rate_per_unit')
  .notEmpty().withMessage('Electricity rate is required')
  .bail()
  .isFloat({ gt: 0 }).withMessage('Electricity rate must be a number greater than 0');

const idParamRule = param('id').isInt({ gt: 0 }).withMessage('Invalid room id');

const createRoomRules = [
  roomNumberRule.custom(async (value) => {
    const existing = await Room.findOne({ where: { room_number: value } });
    if (existing) throw new Error('A room with this number already exists');
    return true;
  }),
  floorRule,
  rentRule,
  rateRule
];

const updateRoomRules = [
  idParamRule,
  body('room_number')
    .optional()
    .trim()
    .isLength({ min: 1, max: 10 }).withMessage('Room number must be 10 characters or fewer')
    .matches(/^[A-Za-z0-9-]+$/).withMessage('Room number can only contain letters, numbers and hyphens')
    .custom(async (value, { req }) => {
      const existing = await Room.findOne({ where: { room_number: value } });
      if (existing && existing.id !== Number(req.params.id)) {
        throw new Error('A room with this number already exists');
      }
      return true;
    }),
  body('floor').optional().trim().isLength({ max: 30 }).withMessage('Floor name must be 30 characters or fewer'),
  body('rent').optional().isFloat({ gt: 0 }).withMessage('Rent must be a number greater than 0'),
  body('rate_per_unit').optional().isFloat({ gt: 0 }).withMessage('Electricity rate must be a number greater than 0')
];

const deleteRoomRules = [idParamRule];

module.exports = { createRoomRules, updateRoomRules, deleteRoomRules };
