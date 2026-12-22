const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Room = sequelize.define('Room', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  room_number: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true
  },
  floor: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  rent: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: process.env.DEFAULT_RENT || 6000
  },
  status: {
    type: DataTypes.ENUM('vacant', 'occupied'),
    allowNull: false,
    defaultValue: 'vacant'
  },
  rate_per_unit: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: process.env.DEFAULT_RATE_PER_UNIT || 8.0
  }
}, {
  tableName: 'rooms'
});

module.exports = Room;
