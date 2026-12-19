import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Zap } from 'lucide-react';
import { Disclaimer } from '../components/common/Disclaimer';
import { FeatureField } from '../components/forms/FeatureField';
import { PredictionResultCard } from '../components/screening/PredictionResultCard';
import { api } from '../services/api';
import type { Patient, PredictResponse } from '../types';
import { FEATURE_DICTIONARY, QUICK_FEATURE_KEYS } from '../utils/dataDictionary';

export function QuickScreeningPage() {
  const { patientId } = useParams<{ patientId?: string }>();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [notes, setNotes] = useState('');
  const [values, setValues] = useState<Record<string, number>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictResponse | null>(null);

  useEffect(() => {
    if (patientId) {
      api.getPatient(patientId).then(setPatient).catch(() => setSubmitError('Gagal memuat data pasien.'));
    }
  }, [patientId]);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    for (const key of QUICK_FEATURE_KEYS) {
      const def = FEATURE_DICTIONARY[key];
      const val = values[key];
      if (val === undefined || Number.isNaN(val)) {
        nextErrors[key] = 'Wajib diisi.';
        continue;
      }
      if (def.min !== undefined && val < def.min) nextErrors[key] = `Minimal ${def.min}.`;
      if (def.max !== undefined && val > def.max) nextErrors[key] = `Maksimal ${def.max}.`;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      if (patientId) {
        const stored = await api.createStoredScreening({
          patient_id: Number(patientId),
          screening_type: 'quick',
          features: values,
          notes: notes.trim() || undefined,
        });
        setResult({
          prediction: stored.prediction,
          label: stored.prediction === 1 ? 'class_1' : 'class_0',
          screening_type: 'quick',
          model: { key: stored.model_key, version: stored.model_version },
          created_at: stored.created_at,
          decision_path: [],
          disclaimer: stored.disclaimer,
        });
      } else {
        const res = await api.predictPublic('quick', values);
        setResult(res);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses prediksi.');
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="space-y-4">
        {patient && (
          <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
            <span>
              Tersimpan ke riwayat pasien: <strong>{patient.display_name}</strong> ({patient.patient_code})
            </span>
            <Link to={`/staff/patients/${patient.id}`} className="font-semibold underline">
              Kembali ke Detail Pasien
            </Link>
          </div>
        )}
        <PredictionResultCard
          result={result}
          submittedFeatures={values}
          patientLabel={patient ? `${patient.display_name} (${patient.patient_code})` : undefined}
          onReset={() => {
            setResult(null);
            setValues({});
            setNotes('');
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <Zap className="h-6 w-6 text-teal-600" />
            Skrining Cepat (5 Indikator)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {patient
              ? `Pasien: ${patient.display_name} (${patient.patient_code}) — hasil akan disimpan ke riwayat pasien.`
              : 'Mode skrining mandiri. Data tidak disimpan permanen ke daftar pasien.'}
          </p>
        </div>
        <Link
          to={patient ? `/staff/patients/${patient.id}` : '/'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali
        </Link>
      </div>

      <Disclaimer compact />

      <form onSubmit={handleSubmit} className="space-y-4">
        {QUICK_FEATURE_KEYS.map((key) => (
          <FeatureField
            key={key}
            feature={FEATURE_DICTIONARY[key]}
            value={values[key]}
            onChange={(val) => {
              setValues((prev) => ({ ...prev, [key]: val }));
              setErrors((prev) => ({ ...prev, [key]: '' }));
            }}
            error={errors[key]}
          />
        ))}

        {patientId && (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <label className="mb-1.5 block text-sm font-semibold text-slate-900">
              Catatan Petugas (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan administratif skrining (bukan catatan medis/resep)..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
        )}

        {submitError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {submitError}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {patientId ? 'Proses & Simpan Skrining' : 'Lihat Hasil Klasifikasi Model'}
          </button>
        </div>
      </form>
    </div>
  );
}
