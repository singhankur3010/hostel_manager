const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');

router.get('/:id', documentController.getDocumentMeta);
router.get('/:id/view', documentController.viewDocument);
router.get('/:id/download', documentController.downloadDocument);

module.exports = router;
