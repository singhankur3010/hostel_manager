# Raj Homes — Frontend (React + Vite + Tailwind)

## Setup
```bash
cp .env.example .env
# edit VITE_API_URL if your backend isn't on localhost:5000

npm install
npm run dev
```

Open `http://localhost:5173`. Make sure the backend (see `../backend/README.md`) is
running and seeded first, or the directory will show a connection error.

## Pages
- **Dashboard** (`/`) — the building directory, grouped by floor, rent shown on
  every room plate. Tap a room to manage it.
- **Room detail** (`/room/:id`) — resident info, rent & electricity rate,
  allocate/replace/checkout, uploaded documents (view/download), meter-reading
  entry with a live bill preview, and full billing history.
- **Manage Rooms** (`/rooms/manage`) — create, edit, or delete rooms. Deleting
  is blocked with a clear message if the room has ever had a tenant, so
  historical data is never silently lost.
- **Meter Sheet** (`/meter-sheet`) — a printable, month-selectable reading
  sheet built dynamically from every room in the database (grouped by floor,
  with each resident's previous reading pre-filled and a blank column to write
  the new one). Use **Print / Save as PDF** to export it.
- **Resident history** (`/room/:id/history`) — every past and current resident
  who has lived in a room.

## Validation & uploads
- `src/utils/validation.js` holds reusable validators (required fields, phone/
  email format, positive numbers, file type & size) shared across every form,
  mirroring the backend's rules so bad input is caught before it's ever sent.
- `src/components/FileUploadField.jsx` is a reusable file-upload control with
  built-in count/type/size checks — used for both the Aadhaar (up to 2 files)
  and security receipt (1 file) uploads in the tenant form.
- Server-side (422) validation errors are automatically mapped back onto the
  right form field if a request still fails after client-side checks pass.
