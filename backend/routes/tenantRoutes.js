const express = require('express');
const router = express.Router();
const tenantController = require('../controllers/tenantController');
const { handleValidationErrors } = require('../middleware/validate');
const {
  addTenantRules,
  checkoutTenantRules,
  addDocumentsRules,
  updateTenantRules,
  settlementRules
} = require('../validators/tenantValidator');
const { tenantDocumentFields, handleUploadErrors } = require('../middleware/upload');

router.post(
  '/',
  tenantDocumentFields,
  handleUploadErrors,
  addTenantRules,
  handleValidationErrors,
  tenantController.addTenant
);

router.post(
  '/:id/documents',
  tenantDocumentFields,
  handleUploadErrors,
  addDocumentsRules,
  handleValidationErrors,
  tenantController.addDocuments
);

router.post('/:id/checkout', checkoutTenantRules, handleValidationErrors, tenantController.checkoutTenant);
router.put('/:id', updateTenantRules, handleValidationErrors, tenantController.updateTenant);
router.get('/:id/settlement', settlementRules, handleValidationErrors, tenantController.getSettlement);
router.get('/room/:roomId/history', tenantController.getRoomHistory);
router.get('/:id', tenantController.getTenantById);

module.exports = router;
