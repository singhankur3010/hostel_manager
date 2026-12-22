const fs = require('fs');
const path = require('path');
const { TenantDocument } = require('../models');
const { UPLOAD_ROOT } = require('../config/uploadConfig');

async function resolveDocument(req, res) {
  const doc = await TenantDocument.findByPk(req.params.id);
  if (!doc) {
    res.status(404).json({ success: false, message: 'Document not found' });
    return null;
  }

  const absolutePath = path.join(UPLOAD_ROOT, doc.stored_path);

  // Guard against the resolved path ever escaping the upload root
  if (!absolutePath.startsWith(UPLOAD_ROOT)) {
    res.status(400).json({ success: false, message: 'Invalid document path' });
    return null;
  }

  if (!fs.existsSync(absolutePath)) {
    res.status(404).json({ success: false, message: 'File is missing from storage' });
    return null;
  }

  return { doc, absolutePath };
}

// GET /api/documents/:id - metadata (used by the UI to render a document list)
exports.getDocumentMeta = async (req, res) => {
  try {
    const doc = await TenantDocument.findByPk(req.params.id, {
      attributes: ['id', 'tenant_id', 'document_type', 'original_name', 'mime_type', 'size_bytes', 'created_at']
    });
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }
    res.json({ success: true, data: doc });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch document', error: err.message });
  }
};

// GET /api/documents/:id/view - stream the file inline (for previewing in-browser)
exports.viewDocument = async (req, res) => {
  try {
    const resolved = await resolveDocument(req, res);
    if (!resolved) return;
    res.setHeader('Content-Type', resolved.doc.mime_type);
    res.setHeader('Content-Disposition', `inline; filename="${resolved.doc.original_name}"`);
    fs.createReadStream(resolved.absolutePath).pipe(res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to load document', error: err.message });
  }
};

// GET /api/documents/:id/download - force a file download
exports.downloadDocument = async (req, res) => {
  try {
    const resolved = await resolveDocument(req, res);
    if (!resolved) return;
    res.download(resolved.absolutePath, resolved.doc.original_name);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to download document', error: err.message });
  }
};
