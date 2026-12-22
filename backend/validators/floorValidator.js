const { body, param } = require('express-validator');
const { Op, where, fn, col } = require('sequelize');
const { Floor } = require('../models');

const idParamRule = param('id').isInt({ gt: 0 }).withMessage('Invalid floor id');

// Floor names are unique ignoring case ("2nd floor" == "2nd Floor").
const nameRule = body('name')
  .trim()
  .notEmpty().withMessage('Floor name is required')
  .bail()
  .isLength({ max: 30 }).withMessage('Floor name must be 30 characters or fewer')
  .bail()
  .custom(async (value, { req }) => {
    const conditions = [where(fn('lower', col('name')), value.toLowerCase())];
    if (req.params && req.params.id) conditions.push({ id: { [Op.ne]: Number(req.params.id) } });
    const existing = await Floor.findOne({ where: { [Op.and]: conditions } });
    if (existing) throw new Error('This floor already exists');
    return true;
  });

const createFloorRules = [nameRule];
const updateFloorRules = [idParamRule, nameRule];
const deleteFloorRules = [idParamRule];

module.exports = { createFloorRules, updateFloorRules, deleteFloorRules };
