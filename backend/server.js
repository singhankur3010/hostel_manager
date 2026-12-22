require('dotenv').config();
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');
const { UPLOAD_ROOT } = require('./config/uploadConfig');

const roomRoutes = require('./routes/roomRoutes');
const floorRoutes = require('./routes/floorRoutes');
const { ensureFloors } = require('./controllers/floorController');
const tenantRoutes = require('./routes/tenantRoutes');
const billRoutes = require('./routes/billRoutes');
const documentRoutes = require('./routes/documentRoutes');
const { startReminderScheduler } = require('./jobs/reminderScheduler');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ success: true, message: 'Raj Homes API is running' }));

app.use('/api/rooms', roomRoutes);
app.use('/api/floors', floorRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/documents', documentRoutes);

// 404 handler
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Generic error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    // Uploaded documents (Aadhaar cards, security receipts) live here, outside
    // any statically-served directory - they're only ever reachable through the
    // /api/documents controller, never by guessing a direct file URL.
    fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

    await sequelize.authenticate();
    console.log('MySQL connection established.');
    // alter:true brings existing tables in line with model changes (e.g. the new
    // billing/reminder columns) without needing a separate migration step.
    await sequelize.sync({ alter: true });
    console.log('Models synced.');
    await ensureFloors();

    startReminderScheduler();

    app.listen(PORT, () => console.log(`Raj Homes API listening on port ${PORT}`));
  } catch (err) {
    console.error('Unable to start server:', err);
    process.exit(1);
  }
}

start();
