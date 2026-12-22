const { Room, Floor, Tenant, ElectricityBill } = require('../models');
const mailConfig = require('../config/mailConfig');
const { sendBillGeneratedEmail, sendPaymentReceiptEmail } = require('../services/emailService');

function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// POST /api/bills - record a new meter reading for a room and auto-calculate the bill.
exports.addReading = async (req, res) => {
  try {
    const { room_id, current_reading, reading_date } = req.body;

    const room = await Room.findByPk(room_id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const tenant = await Tenant.findOne({ where: { room_id, is_active: true } });
    if (!tenant) {
      return res.status(400).json({
        success: false,
        message: 'This room has no active tenant to bill. Add a tenant first.'
      });
    }

    const lastBill = await ElectricityBill.findOne({
      where: { tenant_id: tenant.id },
      order: [['reading_date', 'DESC']]
    });

    const previousReading = lastBill
      ? parseFloat(lastBill.current_reading)
      : parseFloat(tenant.initial_meter_reading);

    const currentReadingNum = parseFloat(current_reading);

    if (currentReadingNum < previousReading) {
      return res.status(400).json({
        success: false,
        message: `Current reading (${currentReadingNum}) cannot be less than the previous reading (${previousReading})`
      });
    }

    const monthYear = reading_date.slice(0, 7); // "YYYY-MM"

    // A tenant can only have one bill per calendar month - stops accidental
    // double-billing if "Enter meter reading" is submitted twice for the same month.
    const duplicateForMonth = await ElectricityBill.findOne({ where: { tenant_id: tenant.id, month_year: monthYear } });
    if (duplicateForMonth) {
      return res.status(409).json({
        success: false,
        message: `A bill for ${monthYear} has already been generated for this tenant.`
      });
    }

    const unitsConsumed = +(currentReadingNum - previousReading).toFixed(2);
    const rate = parseFloat(room.rate_per_unit);
    const electricityAmount = +(unitsConsumed * rate).toFixed(2);
    const rentAmount = parseFloat(room.rent);
    const totalAmount = +(electricityAmount + rentAmount).toFixed(2);
    const dueDate = addDays(reading_date, mailConfig.BILL_DUE_DAYS);

    const bill = await ElectricityBill.create({
      room_id,
      tenant_id: tenant.id,
      reading_date,
      month_year: monthYear,
      previous_reading: previousReading,
      current_reading: currentReadingNum,
      units_consumed: unitsConsumed,
      rate_per_unit: rate,
      amount: electricityAmount,
      rent_amount: rentAmount,
      total_amount: totalAmount,
      status: 'pending',
      generated_at: new Date(),
      due_date: dueDate
    });

    // Email is best-effort: a missing SMTP config or a bad address must never
    // fail bill generation itself, so this is deliberately fire-and-log.
    sendBillGeneratedEmail(bill, tenant, room).catch((err) =>
      console.error('[email] Unexpected error sending bill-generated email:', err)
    );

    res.status(201).json({ success: true, message: 'Bill generated', data: bill });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to record reading', error: err.message });
  }
};

// PATCH /api/bills/:id/pay - mark a bill as paid, stamp the payment time, and
// send the payment receipt email. Stops all further reminders for this bill
// simply by virtue of the reminder sweep only ever querying status='pending'.
exports.markBillPaid = async (req, res) => {
  try {
    const bill = await ElectricityBill.findByPk(req.params.id, {
      include: [
        { model: Tenant, as: 'tenant' },
        { model: Room, as: 'room' }
      ]
    });

    if (!bill) {
      return res.status(404).json({ success: false, message: 'Bill not found' });
    }
    if (bill.status === 'paid') {
      return res.status(409).json({ success: false, message: 'This bill has already been marked as paid.' });
    }

    bill.status = 'paid';
    bill.paid_at = new Date();
    await bill.save();

    sendPaymentReceiptEmail(bill, bill.tenant, bill.room).catch((err) =>
      console.error('[email] Unexpected error sending payment receipt email:', err)
    );

    res.json({ success: true, message: 'Bill marked as paid', data: bill });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to update bill', error: err.message });
  }
};

// POST /api/bills/run-reminders - manually trigger a reminder sweep on demand.
// Not part of the normal user flow (the cron scheduler does this automatically
// once a day); this exists purely so reminder behaviour can be verified
// without waiting for real days to pass.
exports.runReminderSweepNow = async (req, res) => {
  try {
    const { runReminderSweep } = require('../jobs/reminderScheduler');
    const result = await runReminderSweep();
    res.json({ success: true, message: 'Reminder sweep complete', data: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Reminder sweep failed', error: err.message });
  }
};

// GET /api/bills/room/:roomId - full bill history for a room (across every tenant who has lived there)
exports.getBillsByRoom = async (req, res) => {
  try {
    const bills = await ElectricityBill.findAll({
      where: { room_id: req.params.roomId },
      include: [{ model: Tenant, as: 'tenant', attributes: ['id', 'name', 'is_active'] }],
      order: [['reading_date', 'DESC']]
    });

    res.json({ success: true, data: bills });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch bills', error: err.message });
  }
};

// GET /api/bills/tenant/:tenantId - bill history for one specific tenant
exports.getBillsByTenant = async (req, res) => {
  try {
    const bills = await ElectricityBill.findAll({
      where: { tenant_id: req.params.tenantId },
      order: [['reading_date', 'DESC']]
    });

    res.json({ success: true, data: bills });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch bills', error: err.message });
  }
};

// GET /api/bills/meter-sheet - builds the data behind the monthly meter-reading
// document entirely from whatever rooms currently exist in the database. There
// is no fixed room count or layout anywhere in this function: add a 50th room
// tomorrow and it appears here automatically, no code change required.
exports.getMeterSheet = async (req, res) => {
  try {
    const { month } = req.query; // optional "YYYY-MM", defaults to current month below

    const rooms = await Room.findAll({ order: [['room_number', 'ASC']] });

    const targetMonth = month || new Date().toISOString().slice(0, 7);
    const monthStart = `${targetMonth}-01`;
    const monthEnd = `${targetMonth}-31`; // string compare on YYYY-MM-DD, so 31 is a safe upper bound

    const rows = await Promise.all(
      rooms.map(async (roomInstance) => {
        const room = roomInstance.toJSON();

        // Who lived here during the selected month? Decided by move-in/move-out
        // dates, not is_active, so past months show the right resident.
        const tenants = await Tenant.findAll({ where: { room_id: room.id }, order: [['move_in_date', 'DESC']] });
        const tenant = tenants.find((t) => {
          const moveIn = String(t.move_in_date);
          const moveOut = t.move_out_date
            ? String(t.move_out_date)
            : (t.is_active ? null : t.updatedAt.toISOString().slice(0, 10));
          return moveIn <= monthEnd && (moveOut === null || moveOut >= monthStart);
        });

        let previousReading = null;
        let currentReading = null;
        let billed = false;

        if (tenant) {
          const bills = await ElectricityBill.findAll({
            where: { tenant_id: tenant.id },
            order: [['reading_date', 'DESC']]
          });
          const forMonth = bills.find((b) => b.month_year === targetMonth);
          if (forMonth) {
            billed = true;
            previousReading = parseFloat(forMonth.previous_reading);
            currentReading = parseFloat(forMonth.current_reading);
          } else {
            const lastBefore = bills.find((b) => b.month_year < targetMonth);
            previousReading = lastBefore
              ? parseFloat(lastBefore.current_reading)
              : parseFloat(tenant.initial_meter_reading);
          }
        }

        return {
          room_id: room.id,
          room_number: room.room_number,
          floor: room.floor,
          rent: room.rent,
          rate_per_unit: room.rate_per_unit,
          is_vacant: !tenant,
          tenant_name: tenant ? tenant.name : null,
          tenant_phone: tenant ? tenant.phone : null,
          previous_reading: previousReading,
          current_reading: currentReading,
          already_billed_for_target_month: billed
        };
      })
    );

    // Group by floor in the order set in the floor master (Ground Floor, 1st,
    // 2nd, ...). Any floor name not in the master is appended at the end.
    const floorMaster = await Floor.findAll({ order: [['sort_order', 'ASC'], ['id', 'ASC']], raw: true });
    const groupedByFloor = {};
    floorMaster.forEach((f) => {
      const match = rows.filter((r) => r.floor.toLowerCase() === f.name.toLowerCase());
      if (match.length) groupedByFloor[f.name] = match;
    });
    rows.forEach((row) => {
      if (!floorMaster.some((f) => f.name.toLowerCase() === row.floor.toLowerCase())) {
        (groupedByFloor[row.floor] = groupedByFloor[row.floor] || []).push(row);
      }
    });

    res.json({
      success: true,
      data: {
        month: targetMonth,
        total_rooms: rows.length,
        floors: groupedByFloor
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to build meter sheet', error: err.message });
  }
};
