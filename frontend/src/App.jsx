import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import RoomDetail from './pages/RoomDetail';
import TenantHistory from './pages/TenantHistory';
import RoomManagement from './pages/RoomManagement';
import MeterSheet from './pages/MeterSheet';

export default function App() {
  return (
    <div className="min-h-screen font-body">
      <Navbar />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/room/:id" element={<RoomDetail />} />
        <Route path="/room/:id/history" element={<TenantHistory />} />
        <Route path="/rooms/manage" element={<RoomManagement />} />
        <Route path="/meter-sheet" element={<MeterSheet />} />
      </Routes>
    </div>
  );
}
