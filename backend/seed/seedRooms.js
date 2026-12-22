require('dotenv').config();
const { sequelize, Room } = require('../models');

// Builds the bootstrap room list for the property. This only seeds the
// starting set of rooms - once seeded, rooms are fully managed (create/edit/
// delete) through the Room Management screen, so this script is safe to
// re-run at any time (it never overwrites an existing room).
//
// Ground floor: 001-009, 1st floor: 101-113, 2nd floor: 201-213, 3rd floor: 301-313
function buildRoomList() {
  const rooms = [];

  const ranges = [
    { floor: 'Ground Floor', prefix: 0, start: 1, end: 8, rent: 9000, rate_per_unit: 10 },
    { floor: '1st Floor', prefix: 1, start: 1, end: 13, rent: 9000, rate_per_unit: 10 },
    { floor: '2nd Floor', prefix: 2, start: 1, end: 13, rent: 9000, rate_per_unit: 10 },
    { floor: '3rd Floor', prefix: 3, start: 1, end: 13, rent: 9000, rate_per_unit: 10 }
  ];

  ranges.forEach(({ floor, prefix, start, end, rent, rate_per_unit }) => {
    for (let i = start; i <= end; i++) {
      const roomNumber = `${prefix}${String(i).padStart(2, '0')}`;
      rooms.push({ room_number: roomNumber, floor, rent, rate_per_unit });
    }
  });

  return rooms;
}

async function seed() {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // creates tables if they don't exist

    const rooms = buildRoomList();
    let created = 0;

    for (const room of rooms) {
      const [, wasCreated] = await Room.findOrCreate({
        where: { room_number: room.room_number },
        defaults: room
      });
      if (wasCreated) created++;
    }

    console.log(`Seed complete. ${created} new room(s) created out of ${rooms.length} total.`);
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
