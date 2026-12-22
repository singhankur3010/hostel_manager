const { Room, Tenant, ElectricityBill } = require('../models');

// GET /api/rooms - list every room with its current (active) tenant, if any
exports.getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.findAll({
      include: [
        {
          model: Tenant,
          as: 'tenants',
          where: { is_active: true },
          required: false
        }
      ],
      order: [['room_number', 'ASC']]
    });

    const shaped = rooms.map((room) => {
      const r = room.toJSON();
      r.current_tenant = r.tenants && r.tenants.length ? r.tenants[0] : null;
      delete r.tenants;
      return r;
    });

    res.json({ success: true, data: shaped });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch rooms', error: err.message });
  }
};

// GET /api/rooms/:id - single room, current tenant (with documents), and its bill history
exports.getRoomById = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id, {
      include: [
        {
          model: Tenant,
          as: 'tenants',
          where: { is_active: true },
          required: false,
          include: [{ association: 'documents' }]
        },
        {
          model: ElectricityBill,
          as: 'bills',
          include: [{ model: Tenant, as: 'tenant', attributes: ['id', 'name'] }],
          order: [['reading_date', 'DESC']]
        }
      ]
    });

    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const r = room.toJSON();
    r.current_tenant = r.tenants && r.tenants.length ? r.tenants[0] : null;
    delete r.tenants;

    res.json({ success: true, data: r });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch room', error: err.message });
  }
};

// POST /api/rooms - create a new room
exports.createRoom = async (req, res) => {
  try {
    const { room_number, floor, rent, rate_per_unit } = req.body;

    const room = await Room.create({
      room_number: room_number.trim(),
      floor: floor.trim(),
      rent,
      rate_per_unit,
      status: 'vacant'
    });

    res.status(201).json({ success: true, message: 'Room created', data: room });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to create room', error: err.message });
  }
};

// PUT /api/rooms/:id - update room number, floor, rent and/or electricity rate
exports.updateRoom = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const { room_number, floor, rent, rate_per_unit } = req.body;
    if (room_number !== undefined) room.room_number = room_number.trim();
    if (floor !== undefined) room.floor = floor.trim();
    if (rent !== undefined) room.rent = rent;
    if (rate_per_unit !== undefined) room.rate_per_unit = rate_per_unit;

    await room.save();

    res.json({ success: true, message: 'Room updated', data: room });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to update room', error: err.message });
  }
};

// DELETE /api/rooms/:id - remove a room, but only when it's safe to do so.
// A room is only deletable while it has never housed a tenant - this is the
// constraint that keeps historical tenant/bill records from being orphaned or
// silently destroyed by an accidental room deletion.
exports.deleteRoom = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const tenantCount = await Tenant.count({ where: { room_id: room.id } });
    if (tenantCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          'This room has resident history and cannot be deleted. Data integrity requires keeping historical tenant and billing records.'
      });
    }

    await room.destroy();
    res.json({ success: true, message: 'Room deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to delete room', error: err.message });
  }
};
