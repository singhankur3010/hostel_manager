const fs = require('fs');
const path = require('path');
const { Room, Tenant, ElectricityBill, TenantDocument } = require('../models');
const { UPLOAD_ROOT, DOCUMENT_TYPES } = require('../config/uploadConfig');

// Writes the in-memory files multer collected to disk under a folder keyed by
// the tenant's own id, then records each one as a TenantDocument row. Kept as
// a standalone helper so both tenant-creation and later "add more documents"
// flows can reuse the exact same storage logic.
async function persistTenantDocuments(tenantId, files) {
  if (!files) return [];

  const tenantDir = path.join(UPLOAD_ROOT, 'tenants', String(tenantId));
  fs.mkdirSync(tenantDir, { recursive: true });

  const jobs = [];

  (files.aadhaar || []).forEach((file) => {
    jobs.push({ file, document_type: DOCUMENT_TYPES.AADHAAR });
  });
  (files.security_receipt || []).forEach((file) => {
    jobs.push({ file, document_type: DOCUMENT_TYPES.SECURITY_RECEIPT });
  });

  const created = [];
  for (const { file, document_type } of jobs) {
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname)}`;
    const absolutePath = path.join(tenantDir, safeName);
    fs.writeFileSync(absolutePath, file.buffer);

    const relativePath = path.relative(UPLOAD_ROOT, absolutePath);
    const doc = await TenantDocument.create({
      tenant_id: tenantId,
      document_type,
      original_name: file.originalname,
      stored_path: relativePath,
      mime_type: file.mimetype,
      size_bytes: file.size
    });
    created.push(doc);
  }

  return created;
}

const toDateString = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));

// Is everything cleared for this tenant if they leave on moveOutDate?
//  - every bill they were issued must be paid
//  - electricity for the month they leave in must have been billed
async function computeSettlement(tenant, moveOutDate) {
  const leaveOn = toDateString(moveOutDate);
  const bills = await ElectricityBill.findAll({
    where: { tenant_id: tenant.id },
    order: [['reading_date', 'ASC']]
  });

  const pending = bills.filter((b) => b.status === 'pending');
  const totalDue = +pending.reduce((sum, b) => sum + parseFloat(b.total_amount), 0).toFixed(2);
  const month = leaveOn.slice(0, 7);
  const unbilledMonth = bills.some((b) => b.month_year === month) ? null : month;

  return {
    move_out_date: leaveOn,
    pending_bills: pending.map((b) => ({
      id: b.id,
      month_year: b.month_year,
      total_amount: b.total_amount,
      due_date: b.due_date
    })),
    total_due: totalDue,
    unbilled_month: unbilledMonth,
    settled: pending.length === 0 && !unbilledMonth
  };
}

// POST /api/tenants - move a new tenant into a room.
// If the room already has an active tenant, that tenant is checked out
// automatically (their record + bill history + documents are preserved, just
// marked inactive) and the new tenant is allocated to the room.
exports.addTenant = async (req, res) => {
  try {
    const {
      room_id,
      name,
      phone,
      email,
      id_proof_number,
      address,
      move_in_date,
      initial_meter_reading
    } = req.body;

    const room = await Room.findByPk(room_id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    // Deactivate any existing active tenant in this room, preserving their data
    const existingTenant = await Tenant.findOne({ where: { room_id, is_active: true } });
    if (existingTenant) {
      existingTenant.is_active = false;
      existingTenant.move_out_date = move_in_date; // day the old tenant vacated
      const settlement = await computeSettlement(existingTenant, move_in_date);
      existingTenant.settlement_status = settlement.settled ? 'settled' : 'dues_pending';
      existingTenant.dues_at_checkout = settlement.total_due;
      await existingTenant.save();
    }

    const newTenant = await Tenant.create({
      room_id,
      name: name.trim(),
      phone: phone.trim(),
      email: email ? email.trim() : null,
      id_proof_number: id_proof_number ? id_proof_number.trim() : null,
      address: address ? address.trim() : null,
      move_in_date,
      initial_meter_reading: initial_meter_reading || 0,
      is_active: true
    });

    await persistTenantDocuments(newTenant.id, req.files);

    room.status = 'occupied';
    await room.save();

    const withDocuments = await Tenant.findByPk(newTenant.id, {
      include: [{ association: 'documents' }]
    });

    res.status(201).json({
      success: true,
      message: existingTenant
        ? 'Previous tenant checked out and new tenant allocated to the room'
        : 'Tenant allocated to the room',
      data: withDocuments
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to add tenant', error: err.message });
  }
};

// POST /api/tenants/:id/documents - attach more documents to an existing tenant
// (e.g. adding the second Aadhaar card, or the security receipt, after the fact)
exports.addDocuments = async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id);
    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }

    const existingAadhaar = await TenantDocument.count({
      where: { tenant_id: tenant.id, document_type: DOCUMENT_TYPES.AADHAAR }
    });
    const existingReceipt = await TenantDocument.count({
      where: { tenant_id: tenant.id, document_type: DOCUMENT_TYPES.SECURITY_RECEIPT }
    });

    const incomingAadhaar = (req.files?.aadhaar || []).length;
    const incomingReceipt = (req.files?.security_receipt || []).length;

    if (existingAadhaar + incomingAadhaar > 2) {
      return res.status(400).json({ success: false, message: 'This tenant already has 2 Aadhaar documents on file' });
    }
    if (existingReceipt + incomingReceipt > 1) {
      return res.status(400).json({ success: false, message: 'This tenant already has a security receipt on file' });
    }

    const created = await persistTenantDocuments(tenant.id, req.files);
    res.status(201).json({ success: true, message: 'Documents uploaded', data: created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to upload documents', error: err.message });
  }
};

// GET /api/tenants/:id/settlement?move_out_date=YYYY-MM-DD - what is still
// outstanding if this tenant leaves on that date (defaults to today)
exports.getSettlement = async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id);
    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }
    const date = req.query.move_out_date || new Date().toISOString().slice(0, 10);
    res.json({ success: true, data: await computeSettlement(tenant, date) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to check settlement', error: err.message });
  }
};

// POST /api/tenants/:id/checkout - vacate the room.
// Body: move_out_date (last day of stay), allow_unsettled (leave even though
// dues / an unbilled month remain - the outcome is recorded on the tenant).
exports.checkoutTenant = async (req, res) => {
  try {
    const { move_out_date, allow_unsettled } = req.body;
    const tenant = await Tenant.findByPk(req.params.id);

    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }
    if (!tenant.is_active) {
      return res.status(400).json({ success: false, message: 'Tenant has already moved out' });
    }

    const leaveOn = move_out_date || new Date().toISOString().slice(0, 10);
    if (leaveOn < tenant.move_in_date) {
      return res.status(422).json({
        success: false,
        message: 'Last date of stay cannot be before the move-in date.',
        errors: { move_out_date: `Cannot be before the move-in date (${tenant.move_in_date})` }
      });
    }

    const settlement = await computeSettlement(tenant, leaveOn);
    if (!settlement.settled && !allow_unsettled) {
      return res.status(409).json({
        success: false,
        message: 'This resident still has outstanding items. Settle them, or confirm leaving with dues pending.',
        settlement
      });
    }

    tenant.is_active = false;
    tenant.move_out_date = leaveOn;
    tenant.settlement_status = settlement.settled ? 'settled' : 'dues_pending';
    tenant.dues_at_checkout = settlement.total_due;
    await tenant.save();

    const room = await Room.findByPk(tenant.room_id);
    if (room) {
      room.status = 'vacant';
      await room.save();
    }

    res.json({ success: true, message: 'Room vacated', data: tenant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to check out tenant', error: err.message });
  }
};

// PUT /api/tenants/:id - edit a resident's details
exports.updateTenant = async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id);
    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }

    const { name, phone, email, id_proof_number, address, move_in_date, initial_meter_reading } = req.body;

    // The starting reading is the baseline for the first bill, so it is locked
    // once any bill exists for this resident.
    if (initial_meter_reading !== undefined && Number(initial_meter_reading) !== Number(tenant.initial_meter_reading)) {
      const billCount = await ElectricityBill.count({ where: { tenant_id: tenant.id } });
      if (billCount > 0) {
        return res.status(422).json({
          success: false,
          message: 'Please fix the highlighted fields and try again.',
          errors: { initial_meter_reading: 'Cannot be changed after a bill has been generated' }
        });
      }
    }

    if (move_in_date !== undefined && tenant.move_out_date && move_in_date > tenant.move_out_date) {
      return res.status(422).json({
        success: false,
        message: 'Please fix the highlighted fields and try again.',
        errors: { move_in_date: `Cannot be after the move-out date (${tenant.move_out_date})` }
      });
    }

    if (name !== undefined) tenant.name = name.trim();
    if (phone !== undefined) tenant.phone = phone.trim();
    if (email !== undefined) tenant.email = email ? email.trim() : null;
    if (id_proof_number !== undefined) tenant.id_proof_number = id_proof_number ? id_proof_number.trim() : null;
    if (address !== undefined) tenant.address = address ? address.trim() : null;
    if (move_in_date !== undefined) tenant.move_in_date = move_in_date;
    if (initial_meter_reading !== undefined) tenant.initial_meter_reading = initial_meter_reading;

    await tenant.save();

    const withDocuments = await Tenant.findByPk(tenant.id, { include: [{ association: 'documents' }] });
    res.json({ success: true, message: 'Resident updated', data: withDocuments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to update tenant', error: err.message });
  }
};

// GET /api/tenants/:id - single tenant with their bill history and documents
exports.getTenantById = async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.id, {
      include: [
        { model: Room, as: 'room', attributes: ['id', 'room_number', 'floor'] },
        { model: ElectricityBill, as: 'bills', order: [['reading_date', 'DESC']] },
        { association: 'documents' }
      ]
    });

    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }

    res.json({ success: true, data: tenant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch tenant', error: err.message });
  }
};

// GET /api/tenants/room/:roomId/history - every tenant (past + current) who has
// stayed in a room, with a billing summary for their stay
exports.getRoomHistory = async (req, res) => {
  try {
    const tenants = await Tenant.findAll({
      where: { room_id: req.params.roomId },
      include: [{ model: ElectricityBill, as: 'bills', attributes: ['status', 'total_amount', 'units_consumed'] }],
      order: [['move_in_date', 'DESC'], ['id', 'DESC']]
    });

    const data = tenants.map((t) => {
      const j = t.toJSON();
      const bills = j.bills || [];
      delete j.bills;
      return {
        ...j,
        bill_count: bills.length,
        units_total: +bills.reduce((n, b) => n + parseFloat(b.units_consumed), 0).toFixed(2),
        total_billed: +bills.reduce((n, b) => n + parseFloat(b.total_amount), 0).toFixed(2),
        pending_due: +bills
          .filter((b) => b.status === 'pending')
          .reduce((n, b) => n + parseFloat(b.total_amount), 0)
          .toFixed(2)
      };
    });

    res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch room history', error: err.message });
  }
};
