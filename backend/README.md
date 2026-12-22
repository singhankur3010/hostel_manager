# Raj Homes — Backend (Node + Express + Sequelize + MySQL)

## 1. Create the database
```sql
CREATE DATABASE raj_homes;
```

## 2. Configure environment
```bash
cp .env.example .env
# edit .env with your MySQL username/password
```

## 3. Install dependencies
```bash
npm install
```

## 4. Seed the bootstrap room list
Creates rooms `001–009`, `101–113`, `201–213`, `301–313` (48 rooms total) with
realistic default rent/rate values, and runs `sequelize.sync()` to create all
tables. This is a one-time bootstrap — once seeded, rooms are fully managed
(create/edit/delete) from the **Manage Rooms** screen, so re-running this is
always safe (it never overwrites an existing room).
```bash
npm run seed
```

## 5. Run the server
```bash
npm run dev     # with nodemon, auto-restarts on changes
# or
npm start
```

API will be live at `http://localhost:5000/api`. Uploaded documents are
written to `backend/uploads/` (git-ignored) and are **never served as static
files** — they're only reachable through the `/api/documents` controller.

## API Reference

### Rooms
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/rooms` | List all rooms with their current tenant (if occupied) |
| GET | `/api/rooms/:id` | Room detail + current tenant (with documents) + full bill history |
| POST | `/api/rooms` | Create a new room `{ room_number, floor, rent, rate_per_unit }` |
| PUT | `/api/rooms/:id` | Update any of `room_number`, `floor`, `rent`, `rate_per_unit` |
| DELETE | `/api/rooms/:id` | Delete a room — **blocked (409)** if the room has ever had a tenant, to protect historical tenant/bill records |

### Tenants
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/tenants` | Move a tenant into a room (multipart form — see below) |
| POST | `/api/tenants/:id/documents` | Attach more documents to an existing tenant |
| POST | `/api/tenants/:id/checkout` | Move a tenant out without a replacement |
| GET | `/api/tenants/:id` | Tenant detail + bill history + documents |
| GET | `/api/tenants/room/:roomId/history` | Every tenant (past & current) who has lived in a room |

**POST /api/tenants** is `multipart/form-data`:
| Field | Type | Required | Notes |
|---|---|---|---|
| `room_id` | number | yes | Must reference an existing room |
| `name` | string | yes | 2–100 chars, letters/spaces only |
| `phone` | string | yes | 10-digit Indian mobile number |
| `email` | string | no | Valid email format if provided |
| `id_proof_number` | string | no | |
| `address` | string | no | |
| `move_in_date` | date | yes | ISO format |
| `initial_meter_reading` | number | yes | ≥ 0 |
| `aadhaar` | file(s) | no | Up to **2** files |
| `security_receipt` | file | no | Up to **1** file |

Every file field accepts **PDF, JPG, JPEG, or PNG only**, up to **5MB each**
(configurable via `MAX_UPLOAD_MB` in `.env`). Invalid type/size/count is
rejected with a clear message before anything touches the database or disk.

### Electricity Bills
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/bills` | Enter a new meter reading; auto-calculates units, electricity amount, rent, and total. Emails the tenant a "bill generated" notice. |
| PATCH | `/api/bills/:id/pay` | Mark a bill as paid, stamp `paid_at`, and email a payment receipt. Rejects (409) if already paid. |
| POST | `/api/bills/run-reminders` | Manually trigger a reminder sweep (the same logic the daily scheduler runs) — useful for testing without waiting for real days to pass. |
| GET | `/api/bills/room/:roomId` | Full bill history for a room (across all tenants) |
| GET | `/api/bills/tenant/:tenantId` | Bill history for a specific tenant |
| GET | `/api/bills/meter-sheet?month=YYYY-MM` | **Dynamic** meter-reading sheet data for every room currently in the database, grouped by floor |

The bill logic: `units_consumed = current_reading − previous_reading`,
`amount = units_consumed × room.rate_per_unit` (electricity only),
`total_amount = amount + rent_amount` (rent is snapshotted onto the bill at
generation time, so a later rent change never rewrites a past bill). A tenant
can only have one bill per calendar month — a duplicate request for the same
month returns 409.

## Billing emails & reminders
- **On generation** (`POST /api/bills`): the tenant is emailed a "bill generated"
  notice with the full breakdown, due date, and Pending status. Bills default
  to `status: 'pending'`.
- **Mark as Paid** (`PATCH /api/bills/:id/pay`): stamps `paid_at`, flips
  `status` to `paid`, and emails a payment receipt. Since the reminder sweep
  only ever looks at `status: 'pending'` bills, this is also what stops all
  further reminders for that bill.
- **Reminders**: a daily cron job (`REMINDER_CRON_SCHEDULE`, default 9 AM)
  finds every pending bill and sends the next reminder if at least
  `REMINDER_INTERVAL_HOURS` (default 24h) have passed since the last one (or
  since generation, for the first reminder), up to `REMINDER_MAX_COUNT`
  (default 3) reminders total. `reminder_count` and `last_reminder_at` on the
  bill row track this.
- All email sending is **best-effort and non-blocking** — if `SMTP_HOST` /
  `SMTP_USER` / `SMTP_PASS` aren't set, the app logs a warning once and skips
  sending, but bill generation, payments, and reminders all continue to work
  normally. A missing tenant email is handled the same way.
- Email HTML templates live in `emails/` (`billGeneratedEmail.js`,
  `reminderEmail.js`, `receiptEmail.js`), sharing a common layout/table
  (`emailLayout.js`) so styling only lives in one place. `services/emailService.js`
  owns the Nodemailer transporter and is the only place that calls `sendMail`.

`/api/bills/meter-sheet` builds its response by querying `Room.findAll()` at
request time — there is no hardcoded room count or layout anywhere in that
code path. Add or remove rooms via Manage Rooms and the sheet reflects it
immediately.

### Documents
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/documents/:id` | Document metadata |
| GET | `/api/documents/:id/view` | Stream the file inline (for in-browser preview) |
| GET | `/api/documents/:id/download` | Force a file download |

## Validation
All create/update endpoints run through `express-validator` chains
(`validators/`) before hitting a controller — required fields, correct types,
number ranges, date formats, and uniqueness checks (e.g. room number) are all
enforced server-side, independent of whatever the frontend does. Failed
validation returns:
```json
{ "success": false, "message": "...", "errors": { "field_name": "message" } }
```
