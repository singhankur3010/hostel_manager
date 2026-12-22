const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ElectricityBill = sequelize.define('ElectricityBill', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  tenant_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  reading_date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  month_year: {
    type: DataTypes.STRING(7), // e.g. 2026-07
    allowNull: false
  },
  previous_reading: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  current_reading: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  units_consumed: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  rate_per_unit: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  amount: {
    // electricity-only amount (units_consumed * rate_per_unit) - unchanged meaning,
    // kept as-is so nothing that already reads `amount` breaks
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  rent_amount: {
    // snapshot of the room's rent at the moment this bill was generated, so a
    // later rent change never rewrites the amount owed on a past bill
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  total_amount: {
    // rent_amount + amount, stored so it never has to be recomputed inconsistently
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  status: {
    type: DataTypes.ENUM('pending', 'paid'),
    allowNull: false,
    defaultValue: 'pending'
  },
  generated_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  due_date: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  paid_at: {
    type: DataTypes.DATE,
    allowNull: true
  },
  reminder_count: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  last_reminder_at: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'electricity_bills'
});

module.exports = ElectricityBill;
