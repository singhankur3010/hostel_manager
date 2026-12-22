import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RoomAPI, TenantAPI, BillAPI } from '../api/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EditTenantForm from '../components/EditTenantForm';
import UploadDocumentsForm from '../components/UploadDocumentsForm';
import VacateDialog from '../components/VacateDialog';
import { formatDate } from '../utils/dates';
import TenantForm from '../components/TenantForm';
import BillForm from '../components/BillForm';
import BillHistoryTable from '../components/BillHistoryTable';
import DocumentList from '../components/DocumentList';

export default function RoomDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showTenantForm, setShowTenantForm] = useState(false);
  const [showBillForm, setShowBillForm] = useState(false);
  const [notice, setNotice] = useState('');
  const [showEdit, setShowEdit] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [showVacate, setShowVacate] = useState(false);
  const [confirmDlg, setConfirmDlg] = useState(null); // { bill, error } - mark bill as paid
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    load();
  }, [id]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await RoomAPI.getById(id);
      setRoom(res.data.data);
    } catch (err) {
      setNotice('Could not load this room.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTenant = async (payload, files) => {
    await TenantAPI.add({ ...payload, room_id: room.id }, files);
    setShowTenantForm(false);
    setNotice('Resident allocated to the room.');
    load();
  };

  const handleEditTenant = async (payload) => {
    await TenantAPI.update(room.current_tenant.id, payload);
    setShowEdit(false);
    setNotice('Resident details updated.');
    load();
  };

  const handleUploadDocs = async (files) => {
    await TenantAPI.addDocuments(room.current_tenant.id, files);
    setShowUpload(false);
    setNotice('Documents uploaded.');
    load();
  };

  const handleVacated = (date) => {
    setShowVacate(false);
    setNotice(`Room vacated. Last date of stay: ${formatDate(date)}.`);
    load();
  };

  const handleAddReading = async ({ reading_date, current_reading }) => {
    await BillAPI.addReading({ room_id: room.id, reading_date, current_reading });
    setShowBillForm(false);
    setNotice('Electricity bill generated and emailed to the resident.');
    load();
  };

  const handleMarkPaid = (bill) => setConfirmDlg({ bill, error: '' });

  const runConfirmed = async () => {
    const { bill } = confirmDlg;
    setConfirmBusy(true);
    try {
      await BillAPI.markPaid(bill.id);
      setNotice(`Bill for ${bill.month_year} marked as paid. Receipt emailed to the resident.`);
      setConfirmDlg(null);
      load();
    } catch (err) {
      setConfirmDlg((d) => ({ ...d, error: err?.response?.data?.message || 'Something went wrong. Please try again.' }));
    } finally {
      setConfirmBusy(false);
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto px-5 py-10 text-slate">Loading room…</div>;
  if (!room) return <div className="max-w-4xl mx-auto px-5 py-10 text-rust">Room not found.</div>;

  const lastReading = room.current_tenant
    ? (room.bills?.find((b) => b.tenant_id === room.current_tenant.id)?.current_reading ??
       room.current_tenant.initial_meter_reading)
    : null;

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-8">
      <button onClick={() => navigate('/')} className="text-sm text-slate hover:text-ink mb-6 inline-flex items-center gap-1">
        ← Back to directory
      </button>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-brass font-semibold mb-1">{room.floor}</div>
          <h1 className="font-display text-4xl text-ink">Room {room.room_number}</h1>
        </div>
        <span
          className={`text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-sm self-start ${
            room.status === 'occupied' ? 'bg-brass-light text-brass' : 'bg-moss-light text-moss'
          }`}
        >
          {room.status === 'occupied' ? 'In use' : 'Vacant'}
        </span>
      </div>

      <div className="text-sm text-slate font-mono mb-6">₹{room.rent} / month · ₹{room.rate_per_unit}/unit electricity</div>

      {notice && (
        <div className="bg-moss-light text-moss rounded-md px-4 py-2 text-sm mb-6">{notice}</div>
      )}

      {/* Resident card */}
      <div className="plate p-5 mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg text-ink">Current resident</h2>
          <Link to={`/room/${room.id}/history`} className="text-xs text-slate hover:text-ink underline">
            View room history
          </Link>
        </div>

        {room.current_tenant ? (
          <>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm mb-5">
              <InfoRow label="Name" value={room.current_tenant.name} />
              <InfoRow label="Phone" value={room.current_tenant.phone} mono />
              <InfoRow label="Email" value={room.current_tenant.email || '—'} />
              <InfoRow label="ID proof" value={room.current_tenant.id_proof_number || '—'} />
              <InfoRow label="Address" value={room.current_tenant.address || '—'} />
              <InfoRow label="Move-in date" value={formatDate(room.current_tenant.move_in_date)} />
              <InfoRow label="Starting reading" value={room.current_tenant.initial_meter_reading} mono />
            </div>

            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs uppercase tracking-wide text-slate">Documents</div>
                <button onClick={() => setShowUpload(true)} className="text-xs text-brass hover:underline">
                  + Upload documents
                </button>
              </div>
              <DocumentList documents={room.current_tenant.documents} />
            </div>
          </>
        ) : (
          <p className="text-sm text-slate italic mb-5">No resident currently allocated to this room.</p>
        )}

        <div className="flex flex-wrap gap-3">
          <button onClick={() => setShowTenantForm(true)} className="btn-primary">
            {room.current_tenant ? 'Replace resident' : 'Allocate resident'}
          </button>
          {room.current_tenant && (
            <button onClick={() => setShowEdit(true)} className="btn-ghost">
              Edit details
            </button>
          )}
          {room.current_tenant && (
            <button onClick={() => setShowVacate(true)} className="btn-ghost">
              Vacate room
            </button>
          )}
        </div>
      </div>

      {/* Electricity billing */}
      <div className="plate p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg text-ink">Electricity billing</h2>
          <span className="text-xs text-slate font-mono">Rate: ₹{room.rate_per_unit}/unit</span>
        </div>

        {room.current_tenant ? (
          <button onClick={() => setShowBillForm(true)} className="btn-accent mb-5">
            Enter meter reading
          </button>
        ) : (
          <p className="text-sm text-slate italic mb-5">Allocate a resident before recording meter readings.</p>
        )}

        <BillHistoryTable bills={room.bills} onMarkPaid={handleMarkPaid} />
      </div>

      {showTenantForm && (
        <Modal title={room.current_tenant ? 'Replace resident' : 'Allocate resident'} onClose={() => setShowTenantForm(false)}>
          <TenantForm currentTenant={room.current_tenant} onSubmit={handleAddTenant} onCancel={() => setShowTenantForm(false)} />
        </Modal>
      )}

      {showBillForm && room.current_tenant && (
        <Modal title="Enter meter reading" onClose={() => setShowBillForm(false)}>
          <BillForm
            lastReading={Number(lastReading)}
            ratePerUnit={Number(room.rate_per_unit)}
            onSubmit={handleAddReading}
            onCancel={() => setShowBillForm(false)}
          />
        </Modal>
      )}

      {showEdit && room.current_tenant && (
        <Modal title="Edit resident" onClose={() => setShowEdit(false)}>
          <EditTenantForm
            tenant={room.current_tenant}
            readingLocked={(room.bills || []).some((b) => b.tenant_id === room.current_tenant.id)}
            onSubmit={handleEditTenant}
            onCancel={() => setShowEdit(false)}
          />
        </Modal>
      )}

      {showUpload && room.current_tenant && (
        <Modal title="Upload documents" onClose={() => setShowUpload(false)}>
          <UploadDocumentsForm tenant={room.current_tenant} onSubmit={handleUploadDocs} onCancel={() => setShowUpload(false)} />
        </Modal>
      )}

      {showVacate && room.current_tenant && (
        <VacateDialog tenant={room.current_tenant} onDone={handleVacated} onCancel={() => setShowVacate(false)} />
      )}

      {confirmDlg && (
        <ConfirmDialog
          title="Mark bill as paid"
          message={`Mark the ${confirmDlg.bill.month_year} bill (₹${confirmDlg.bill.total_amount}) as paid?`}
          confirmLabel="Mark as paid"
          busy={confirmBusy}
          error={confirmDlg.error}
          onConfirm={runConfirmed}
          onCancel={() => setConfirmDlg(null)}
        />
      )}
    </div>
  );
}

function InfoRow({ label, value, mono }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-slate">{label}</div>
      <div className={`text-ink ${mono ? 'font-mono' : ''}`}>{value}</div>
    </div>
  );
}
