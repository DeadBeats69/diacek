import {
  Activity,
  BarChart3,
  Cpu,
  History,
  Home,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';

export function StaffLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/staff/dashboard', label: 'Dashboard', icon: BarChart3 },
    { to: '/staff/patients', label: 'Data Pasien', icon: Users },
    { to: '/staff/screenings', label: 'Riwayat Skrining', icon: History },
    { to: '/staff/model-info', label: 'Informasi Model', icon: Cpu },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto bg-slate-900 text-slate-100 md:flex">
        <div className="border-b border-slate-800 px-5 py-4">
          <Link to="/staff/dashboard" className="flex items-center gap-2.5 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500 text-slate-950">
              <Activity className="h-4 w-4" />
            </span>
            <span className="text-sm">Panel Petugas</span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                    isActive
                      ? 'bg-teal-500/15 text-teal-400 font-medium'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}

          {user?.role === 'admin' && (
            <NavLink
              to="/staff/admin/users"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  isActive
                    ? 'bg-teal-500/15 text-teal-400 font-medium'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Settings className="h-4 w-4" />
              Akun Petugas (Admin)
            </NavLink>
          )}
        </nav>

        <div className="border-t border-slate-800 p-4 space-y-3">
          <div className="text-xs">
            <p className="font-medium text-white truncate">{user?.full_name}</p>
            <p className="text-slate-400 capitalize">Role: {user?.role}</p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              <Home className="h-3.5 w-3.5" />
              Beranda
            </Link>
            <button
              onClick={handleLogout}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col min-w-0 md:ml-64">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <Link to="/staff/dashboard" className="font-semibold text-slate-900">
            Panel Petugas
          </Link>
          <div className="flex items-center gap-2 text-xs">
            <Link to="/staff/patients" className="rounded bg-slate-100 px-2.5 py-1.5">
              Pasien
            </Link>
            <Link to="/staff/screenings" className="rounded bg-slate-100 px-2.5 py-1.5">
              Riwayat
            </Link>
            <button onClick={handleLogout} className="rounded bg-rose-50 px-2.5 py-1.5 text-rose-700">
              Keluar
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
