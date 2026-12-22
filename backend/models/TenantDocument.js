const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { DOCUMENT_TYPES } = require('../config/uploadConfig');

const TenantDocument = sequelize.define('TenantDocument', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  tenant_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  document_type: {
    type: DataTypes.ENUM(DOCUMENT_TYPES.AADHAAR, DOCUMENT_TYPES.SECURITY_RECEIPT),
    allowNull: false
  },
  original_name: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  // path on disk, relative to the upload root - never expose this directly to clients
  stored_path: {
    type: DataTypes.STRING(500),
    allowNull: false
  },
  mime_type: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  size_bytes: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  tableName: 'tenant_documents'
});

module.exports = TenantDocument;
