import { Link, useLocation } from 'react-router-dom';

export default function Navbar() {
  const { pathname } = useLocation();
  const isActive = (path) => (path === '/' ? pathname === '/' : pathname.startsWith(path));

  return (
    <header className="sticky top-0 z-30 bg-ink text-paper no-print">
      <div className="max-w-6xl mx-auto px-5 md:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-3 group">
          <span className="w-9 h-9 rounded-md bg-brass flex items-center justify-center font-display font-700 text-ink text-lg">
            R
          </span>
          <div className="leading-tight">
            <div className="font-display text-lg tracking-wide">Raj Homes</div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-paper/60">Resident Directory</div>
          </div>
        </Link>
        <nav className="text-sm font-medium text-paper/80 flex items-center gap-5">
          <Link to="/" className={`hover:text-brass transition-colors ${isActive('/') ? 'text-brass' : ''}`}>
            Directory
          </Link>
          <Link
            to="/rooms/manage"
            className={`hover:text-brass transition-colors ${isActive('/rooms/manage') ? 'text-brass' : ''}`}
          >
            Manage Rooms
          </Link>
          <Link
            to="/meter-sheet"
            className={`hover:text-brass transition-colors ${isActive('/meter-sheet') ? 'text-brass' : ''}`}
          >
            Meter Sheet
          </Link>
        </nav>
      </div>
    </header>
  );
}
