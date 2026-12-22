const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Master list of floors that can be picked when creating/editing a room.
// Rooms still store the floor name as plain text (Room.floor), so every other
// feature that groups by floor keeps working unchanged.
const Floor = sequelize.define('Floor', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true
  },
  sort_order: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  }
}, {
  tableName: 'floors'
});

module.exports = Floor;
