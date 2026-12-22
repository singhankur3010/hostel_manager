# Raj Homes — PG Resident & Electricity Billing Platform

A full-stack app to manage rooms, residents, and electricity billing for a PG
(paying-guest) property named **Raj Homes**.

- **Backend:** Node.js + Express + Sequelize ORM + MySQL
- **Frontend:** React (Vite) + Tailwind CSS

## Bootstrap room list
The seeder creates a starting set of 48 rooms (fully editable afterwards via
**Manage Rooms**):
- Ground floor: `001`–`009`
- 1st floor: `101`–`113`
- 2nd floor: `201`–`213`
- 3rd floor: `301`–`313`

## Core features
1. **Resident directory** — every room shown as a card with rent and, if
   occupied, who lives there.
2. **Room management** — full create/edit/delete for rooms. Deleting a room
   is blocked if it has ever had a tenant, so historical tenant and billing
   records can never be silently orphaned or lost.
3. **Room rent** — every room has an editable monthly rent, stored in the
   database and shown everywhere room details appear (directory, room detail,
   room management table, meter sheet).
4. **Add / replace resident** — allocate a resident to a room. If the room is
   already occupied, the previous resident is automatically checked out —
   their record, bill history, and documents are preserved, just marked
   inactive — and the new resident takes over the room.
5. **Document uploads** — up to 2 Aadhaar cards (covering 2 occupants) and 1
   security money receipt per tenant, validated for file type (PDF/JPG/JPEG/
   PNG) and size (5MB max) on both frontend and backend, stored outside any
   public directory and only reachable through an authenticated-style API
   (view inline or download).
6. **Electricity billing per room** — enter a meter reading each month; the
   app remembers the last reading for the room's current resident and
   automatically calculates:
   - `units_consumed = current_reading − previous_reading`
   - `amount = units_consumed × rate_per_unit`

   The first reading for a new resident is compared against the meter reading
   captured on their move-in day, so billing stays accurate right after a
   tenant swap.
7. **Dynamic meter reading sheet** — a printable, per-floor reading sheet
   generated at request time from whatever rooms exist in the database. Add a
   49th room tomorrow and it appears automatically — nothing is hardcoded.
8. **Resident history per room** — a full timeline of who has lived in each
   room and when.
9. **Validation everywhere** — required fields, correct types, number ranges,
   and file type/size are all validated on both the frontend (fast feedback,
   blocks bad submissions) and backend (source of truth, via
   `express-validator`), with matching, field-level error messages.
10. **Bill payment tracking & automated emails** — every generated bill starts
    as Pending; a landlord can mark it Paid with one click. Tenants are
    emailed automatically when a bill is generated, once a day (up to 3 times)
    while it's still pending, and again with a receipt the moment it's marked
    paid — all via Nodemailer + a node-cron scheduler, configured entirely
    through environment variables.

## Getting started
1. Set up the backend first — see [`backend/README.md`](./backend/README.md).
2. Then the frontend — see [`frontend/README.md`](./frontend/README.md).

Quick start:
```bash
# Terminal 1
cd backend
cp .env.example .env   # add your MySQL credentials
npm install
npm run seed             # creates tables + the 48 bootstrap rooms
npm run dev

# Terminal 2
cd frontend
cp .env.example .env
npm install
npm run dev
```

Then open `http://localhost:5173`.

## Project structure
```
raj-homes/
├── backend/
│   ├── config/               database connection + shared upload config
│   ├── models/                Room, Tenant, TenantDocument, ElectricityBill + associations
│   ├── middleware/            multer upload handling, validation-error handler
│   ├── validators/            express-validator rule sets per resource
│   ├── controllers/           room / tenant / bill / document business logic
│   ├── routes/                 Express routes
│   ├── seed/seedRooms.js       bootstraps the 48 starting rooms
│   ├── uploads/                 stored tenant documents (git-ignored)
│   └── server.js
└── frontend/
    └── src/
        ├── api/api.js            Axios API client
        ├── utils/                shared validation helpers + constants
        ├── components/           RoomCard, TenantForm, RoomForm, FileUploadField, etc.
        └── pages/                Dashboard, RoomDetail, RoomManagement, MeterSheet, TenantHistory
```
