import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ClipboardList, Loader2 } from 'lucide-react';
import { Disclaimer } from '../components/common/Disclaimer';
import { FeatureField } from '../components/forms/FeatureField';
import { PredictionResultCard } from '../components/screening/PredictionResultCard';
import { api } from '../services/api';
import type { Patient, PredictResponse } from '../types';
import { FEATURE_DICTIONARY, FULL_GROUPS } from '../utils/dataDictionary';

export function FullScreeningPage() {
  const { patientId } = useParams<{ patientId?: string }>();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [step, setStep] = useState(0);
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

  const currentGroup = FULL_GROUPS[step];
  const groupFeatures = Object.values(FEATURE_DICTIONARY).filter((f) => f.group === currentGroup.id);

  const validateCurrentStep = (): boolean => {
    const nextErrors: Record<string, string> = {};
    for (const def of groupFeatures) {
      const val = values[def.key];
      if (val === undefined || Number.isNaN(val)) {
        nextErrors[def.key] = 'Wajib diisi.';
        continue;
      }
      if (def.min !== undefined && val < def.min) nextErrors[def.key] = `Minimal ${def.min}.`;
      if (def.max !== undefined && val > def.max) nextErrors[def.key] = `Maksimal ${def.max}.`;
      if (def.type === 'integer' && !Number.isInteger(val)) nextErrors[def.key] = 'Harus bilangan bulat.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setStep((s) => Math.min(s + 1, FULL_GROUPS.length - 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validateCurrentStep()) return;

    setLoading(true);
    try {
      if (patientId) {
        const stored = await api.createStoredScreening({
          patient_id: Number(patientId),
          screening_type: 'full',
          features: values,
          notes: notes.trim() || undefined,
        });
        setResult({
          prediction: stored.prediction,
          label: stored.prediction === 1 ? 'class_1' : 'class_0',
          screening_type: 'full',
          model: { key: stored.model_key, version: stored.model_version },
          created_at: stored.created_at,
          decision_path: [],
          disclaimer: stored.disclaimer,
        });
      } else {
        const res = await api.predictPublic('full', values);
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
            setStep(0);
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
            <ClipboardList className="h-6 w-6 text-teal-600" />
            Skrining Lengkap (21 Indikator)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {patient
              ? `Pasien: ${patient.display_name} (${patient.patient_code})`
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

      {/* Progress Indicator */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-700">
          <span>
            Langkah {step + 1} dari {FULL_GROUPS.length}: {currentGroup.title}
          </span>
          <span>{Math.round(((step + 1) / FULL_GROUPS.length) * 100)}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-teal-600 transition-all duration-300"
            style={{ width: `${((step + 1) / FULL_GROUPS.length) * 100}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">{currentGroup.description}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {groupFeatures.map((def) => (
          <FeatureField
            key={def.key}
            feature={def}
            value={values[def.key]}
            onChange={(val) => {
              setValues((prev) => ({ ...prev, [def.key]: val }));
              setErrors((prev) => ({ ...prev, [def.key]: '' }));
            }}
            error={errors[def.key]}
          />
        ))}

        {step === FULL_GROUPS.length - 1 && patientId && (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <label className="mb-1.5 block text-sm font-semibold text-slate-900">
              Catatan Petugas (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan administratif skrining..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
        )}

        {submitError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {submitError}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" /> Sebelumnya
          </button>

          {step < FULL_GROUPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Selanjutnya <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-teal-700 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {patientId ? 'Proses & Simpan Skrining' : 'Lihat Hasil Klasifikasi Model'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
