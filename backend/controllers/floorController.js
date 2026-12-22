const fs = require('fs');
const path = require('path');
const { sequelize, Room, Floor, Tenant, TenantDocument, ElectricityBill } = require('../models');
const { UPLOAD_ROOT } = require('../config/uploadConfig');

const DEFAULT_FLOORS = ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor'];

// Runs once at startup. When the floors table is empty, fills it with the
// original four floors plus any floor names already used by existing rooms, so
// nothing that exists today disappears from the dropdown.
exports.ensureFloors = async () => {
  if ((await Floor.count()) > 0) return;

  const roomFloors = await Room.findAll({ attributes: ['floor'], group: ['floor'], raw: true });
  const names = [...DEFAULT_FLOORS];
  roomFloors.forEach(({ floor }) => {
    if (floor && !names.some((n) => n.toLowerCase() === floor.toLowerCase())) names.push(floor);
  });

  await Floor.bulkCreate(names.map((name, i) => ({ name, sort_order: i })));
};

// GET /api/floors - every floor with the number of rooms on it
exports.getAllFloors = async (req, res) => {
  try {
    const floors = await Floor.findAll({ order: [['sort_order', 'ASC'], ['id', 'ASC']] });
    const rooms = await Room.findAll({ attributes: ['floor'], raw: true });

    const data = floors.map((f) => ({
      ...f.toJSON(),
      room_count: rooms.filter((r) => r.floor.toLowerCase() === f.name.toLowerCase()).length
    }));

    res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch floors', error: err.message });
  }
};

// POST /api/floors - add a floor
exports.createFloor = async (req, res) => {
  try {
    const maxOrder = await Floor.max('sort_order');
    const floor = await Floor.create({
      name: req.body.name.trim(),
      sort_order: (maxOrder ?? -1) + 1
    });
    res.status(201).json({ success: true, message: 'Floor added', data: { ...floor.toJSON(), room_count: 0 } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to add floor', error: err.message });
  }
};

// PUT /api/floors/:id - rename a floor; rooms on it follow the new name
exports.updateFloor = async (req, res) => {
  try {
    const floor = await Floor.findByPk(req.params.id);
    if (!floor) {
      return res.status(404).json({ success: false, message: 'Floor not found' });
    }

    const oldName = floor.name;
    const newName = req.body.name.trim();

    await sequelize.transaction(async (t) => {
      floor.name = newName;
      await floor.save({ transaction: t });
      if (oldName !== newName) {
        await Room.update({ floor: newName }, { where: { floor: oldName }, transaction: t });
      }
    });

    res.json({ success: true, message: 'Floor updated', data: floor });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to update floor', error: err.message });
  }
};

// DELETE /api/floors/:id - normally only while no room is on the floor.
// With ?force=true the floor AND everything on it is permanently removed:
// its rooms, their tenants, bills and uploaded documents.
exports.deleteFloor = async (req, res) => {
  try {
    const floor = await Floor.findByPk(req.params.id);
    if (!floor) {
      return res.status(404).json({ success: false, message: 'Floor not found' });
    }

    const force = req.query.force === 'true';
    const rooms = await Room.findAll({ where: { floor: floor.name }, attributes: ['id'], raw: true });
    const roomCount = rooms.length;

    if (roomCount > 0 && force) {
      const roomIds = rooms.map((r) => r.id);
      const tenants = await Tenant.findAll({ where: { room_id: roomIds }, attributes: ['id'], raw: true });
      const tenantIds = tenants.map((t) => t.id);

      await sequelize.transaction(async (t) => {
        await ElectricityBill.destroy({ where: { room_id: roomIds }, transaction: t });
        if (tenantIds.length) {
          await ElectricityBill.destroy({ where: { tenant_id: tenantIds }, transaction: t });
          await TenantDocument.destroy({ where: { tenant_id: tenantIds }, transaction: t });
          await Tenant.destroy({ where: { id: tenantIds }, transaction: t });
        }
        await Room.destroy({ where: { id: roomIds }, transaction: t });
        await floor.destroy({ transaction: t });
      });

      // Best-effort cleanup of uploaded files once the database change is committed
      tenantIds.forEach((id) => {
        fs.rm(path.join(UPLOAD_ROOT, 'tenants', String(id)), { recursive: true, force: true }, () => {});
      });

      return res.json({ success: true, message: `Floor and ${roomCount} room${roomCount === 1 ? '' : 's'} permanently deleted` });
    }

    if (roomCount > 0) {
      return res.status(409).json({
        success: false,
        message: `This floor has ${roomCount} room${roomCount === 1 ? '' : 's'}. Move or delete them first, or use Force delete.`,
        has_rooms: true
      });
    }

    await floor.destroy();
    res.json({ success: true, message: 'Floor deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to delete floor', error: err.message });
  }
};
