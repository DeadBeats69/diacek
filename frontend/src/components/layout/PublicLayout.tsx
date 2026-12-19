import { Activity, BookOpen, Info, LogIn, ShieldCheck } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';

export function PublicLayout() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-900 text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500 text-slate-950">
              <Activity className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-sm sm:text-base">DiaCek</span>
              <span className="block text-[11px] font-normal text-slate-300">
                Prototipe Akademik • BRFSS 2015
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2 text-sm">
            <NavLink
              to="/screening/quick"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 transition ${
                  isActive ? 'bg-teal-500 text-slate-950 font-medium' : 'text-slate-200 hover:bg-slate-800'
                }`
              }
            >
              Skrining Cepat
            </NavLink>
            <NavLink
              to="/screening/full"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 transition ${
                  isActive ? 'bg-teal-500 text-slate-950 font-medium' : 'text-slate-200 hover:bg-slate-800'
                }`
              }
            >
              Skrining Lengkap
            </NavLink>
            <NavLink
              to="/education"
              className={({ isActive }) =>
                `hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                  isActive ? 'bg-slate-800 text-teal-400' : 'text-slate-200 hover:bg-slate-800'
                }`
              }
            >
              <BookOpen className="h-4 w-4" />
              Edukasi
            </NavLink>
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `hidden md:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                  isActive ? 'bg-slate-800 text-teal-400' : 'text-slate-200 hover:bg-slate-800'
                }`
              }
            >
              <Info className="h-4 w-4" />
              Tentang Model
            </NavLink>

            {user ? (
              <Link
                to="/staff/dashboard"
                className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 font-medium text-white hover:bg-teal-500"
              >
                <ShieldCheck className="h-4 w-4" />
                Panel Petugas
              </Link>
            ) : (
              <Link
                to="/login"
                className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-600 px-3 py-1.5 text-slate-100 hover:bg-slate-800"
              >
                <LogIn className="h-4 w-4" />
                Login Petugas
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        DiaCek • Prototipe Akademik Data Mining (Decision Tree Classifier, BRFSS 2015) • Bukan Alat Diagnosis Medis
      </footer>
    </div>
  );
}
