const sequelize = require('../config/database');
const Room = require('./Room');
const Floor = require('./Floor');
const Tenant = require('./Tenant');
const TenantDocument = require('./TenantDocument');
const ElectricityBill = require('./ElectricityBill');

// A Room has many Tenants over time (history)
Room.hasMany(Tenant, { foreignKey: 'room_id', as: 'tenants' });
Tenant.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

// A Room has many bills, a Tenant has many bills (their own billing history)
Room.hasMany(ElectricityBill, { foreignKey: 'room_id', as: 'bills' });
ElectricityBill.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

Tenant.hasMany(ElectricityBill, { foreignKey: 'tenant_id', as: 'bills' });
ElectricityBill.belongsTo(Tenant, { foreignKey: 'tenant_id', as: 'tenant' });

// A Tenant has their uploaded documents (Aadhaar cards, security receipt).
// Cascades so documents never dangle if a tenant record is ever hard-deleted.
Tenant.hasMany(TenantDocument, { foreignKey: 'tenant_id', as: 'documents', onDelete: 'CASCADE' });
TenantDocument.belongsTo(Tenant, { foreignKey: 'tenant_id', as: 'tenant' });

module.exports = {
  sequelize,
  Room,
  Floor,
  Tenant,
  TenantDocument,
  ElectricityBill
};
