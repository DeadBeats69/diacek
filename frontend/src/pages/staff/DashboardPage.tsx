import { useEffect, useState } from 'react';
import { BarChart3, Download, Users, Activity, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { api } from '../../services/api';
import type { DashboardSummary } from '../../types';

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getDashboardSummary()
      .then(setSummary)
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Memuat ringkasan dashboard...</div>;
  if (error || !summary) {
    return <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error || 'Data kosong'}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <BarChart3 className="h-6 w-6 text-teal-600" />
            Dashboard Skrining Aplikasi
          </h1>
          <p className="mt-1 text-xs text-slate-500">{summary.analytics_note}</p>
        </div>

        <button
          type="button"
          onClick={() => api.downloadCsvReport()}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Download className="h-4 w-4" />
          Ekspor CSV
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Skrining Tersimpan</span>
            <Activity className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{summary.total_screenings}</p>
          <p className="mt-1 text-xs text-slate-500">
            Quick: {summary.quick_count} • Full: {summary.full_count}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Pasien Aktif</span>
            <Users className="h-4 w-4 text-slate-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{summary.total_patients}</p>
          <p className="mt-1 text-xs text-slate-500">Terdaftar di aplikasi</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Hasil Kelas 0</span>
            <CheckCircle2 className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-teal-700">{summary.class_0_count}</p>
          <p className="mt-1 text-xs text-slate-500">Menurut model/dataset</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Hasil Kelas 1</span>
            <AlertCircle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">{summary.class_1_count}</p>
          <p className="mt-1 text-xs text-slate-500">Menurut model/dataset</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-sm font-bold text-slate-900">Tren Skrining Harian</h2>
        {summary.trend.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Belum ada catatan skrining pasien yang tersimpan.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="class_0" name="Kelas 0" fill="#0d9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="class_1" name="Kelas 1" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Skrining Terbaru</h2>
        {summary.recent_screenings.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada data skrining.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Waktu</th>
                  <th className="py-2 pr-4">Pasien</th>
                  <th className="py-2 pr-4">Mode</th>
                  <th className="py-2 pr-4">Klasifikasi</th>
                  <th className="py-2">Versi Model</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.recent_screenings.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">
                      {new Date(s.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">
                      {s.patient_name || '-'} ({s.patient_code || '-'})
                    </td>
                    <td className="py-2.5 pr-4 capitalize">{s.screening_type}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          s.prediction === 1
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-teal-100 text-teal-900'
                        }`}
                      >
                        {s.result_label}
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {s.model_key} v{s.model_version}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
