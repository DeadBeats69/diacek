import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArrowLeft, ClipboardList, Zap } from 'lucide-react';
import { api } from '../../services/api';
import type { Patient, StoredScreening } from '../../types';

export function PatientDetailPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [screenings, setScreenings] = useState<StoredScreening[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!patientId) return;
    Promise.all([api.getPatient(patientId), api.getPatientScreenings(patientId)])
      .then(([p, s]) => {
        setPatient(p);
        setScreenings(s);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat detail pasien.'))
      .finally(() => setLoading(false));
  }, [patientId]);

  const handleArchive = async () => {
    if (!patient) return;
    if (!window.confirm(`Arsipkan pasien ${patient.display_name} (${patient.patient_code})?`)) return;
    await api.updatePatient(patient.id, { archived: true });
    navigate('/staff/patients');
  };

  if (loading) return <div className="text-sm text-slate-500">Memuat detail pasien...</div>;
  if (error || !patient) {
    return <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error || 'Pasien tidak ditemukan'}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/staff/patients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Pasien
        </Link>
        <button
          type="button"
          onClick={handleArchive}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
        >
          <Archive className="h-3.5 w-3.5" /> Arsipkan Pasien
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
              {patient.patient_code}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{patient.display_name}</h1>
            <p className="mt-1 text-xs text-slate-500">
              Terdaftar: {new Date(patient.created_at).toLocaleString('id-ID')}
              {patient.contact ? ` • Kontak: ${patient.contact}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to={`/staff/patients/${patient.id}/screen/quick`}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Zap className="h-4 w-4" /> Skrining Cepat
            </Link>
            <Link
              to={`/staff/patients/${patient.id}/screen/full`}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <ClipboardList className="h-4 w-4" /> Skrining Lengkap
            </Link>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-slate-900">Riwayat Skrining Pasien</h2>
        {screenings.length === 0 ? (
          <p className="text-sm text-slate-500">Pasien ini belum memiliki riwayat skrining.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Waktu</th>
                  <th className="py-2 pr-4">Mode</th>
                  <th className="py-2 pr-4">Klasifikasi</th>
                  <th className="py-2 pr-4">Model</th>
                  <th className="py-2">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {screenings.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">
                      {new Date(s.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 pr-4 capitalize">{s.screening_type}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          s.prediction === 1 ? 'bg-amber-100 text-amber-900' : 'bg-teal-100 text-teal-900'
                        }`}
                      >
                        {s.result_label}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">
                      {s.model_key} v{s.model_version}
                    </td>
                    <td className="py-2.5 text-xs text-slate-600">{s.notes || '-'}</td>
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
