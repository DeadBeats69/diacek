import { CheckCircle2, Download, GitBranch, Info, RotateCcw } from 'lucide-react';
import type { PredictResponse } from '../../types';
import { FEATURE_DICTIONARY, formatFeatureValue } from '../../utils/dataDictionary';
import { downloadScreeningPdf } from '../../utils/screeningPdf';
import { Disclaimer } from '../common/Disclaimer';

interface PredictionResultCardProps {
  result: PredictResponse;
  submittedFeatures: Record<string, number>;
  patientLabel?: string;
  onReset?: () => void;
}

export function PredictionResultCard({
  result,
  submittedFeatures,
  patientLabel,
  onReset,
}: PredictionResultCardProps) {
  const isClassOne = result.prediction === 1;

  const handleDownloadSummary = () => {
    downloadScreeningPdf({ result, submittedFeatures, patientLabel });
  };

  return (
    <div className="space-y-6">
      <div
        className={`rounded-2xl border p-6 shadow-sm ${
          isClassOne
            ? 'border-amber-300 bg-amber-50/70'
            : 'border-teal-300 bg-teal-50/70'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isClassOne ? 'bg-amber-200 text-amber-950' : 'bg-teal-200 text-teal-950'
              }`}
            >
              {isClassOne ? <Info className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Klasifikasi Model: {result.label} (Kelas {result.prediction})
            </span>

            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {isClassOne
                ? 'Terindikasi pada Kelompok Positif (Kelas 1 menurut Model/Dataset)'
                : 'Tidak Terindikasi pada Kelompok Positif (Kelas 0 menurut Model/Dataset)'}
            </h2>
            <p className="text-sm text-slate-700">
              {isClassOne
                ? 'Berdasarkan pola data survei BRFSS 2015, kombinasi indikator yang dimasukkan berada pada kelompok kelas 1 menurut model Decision Tree.'
                : 'Berdasarkan pola data survei BRFSS 2015, kombinasi indikator yang dimasukkan berada pada kelompok kelas 0 menurut model Decision Tree.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadSummary}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Unduh Ringkasan
            </button>
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
                Skrining Ulang
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-4 text-xs text-slate-600 sm:grid-cols-3">
          <div>
            <span className="font-semibold text-slate-800">Mode:</span>{' '}
            {result.screening_type === 'quick' ? 'Quick Screening (5 Fitur)' : 'Full Screening (21 Fitur)'}
          </div>
          <div>
            <span className="font-semibold text-slate-800">Model:</span> {result.model.key} v{result.model.version}
          </div>
          <div>
            <span className="font-semibold text-slate-800">Waktu:</span>{' '}
            {new Date(result.created_at).toLocaleString('id-ID')}
          </div>
        </div>
      </div>

      <Disclaimer text={result.disclaimer} />

      {result.decision_path.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <GitBranch className="h-4 w-4 text-teal-600" />
            Jalur Keputusan Pohon (Interpretasi Lokal Model)
          </div>
          <p className="mb-3 text-xs text-slate-500">
            Nilai input Anda mengikuti jalur pemisahan node berikut pada pohon keputusan (bukan bukti hubungan sebab-akibat medis):
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {result.decision_path.map((step, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700"
              >
                {idx + 1}. {step}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Ringkasan Input</h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(submittedFeatures).map(([key, val]) => (
            <div key={key} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <span className="block text-slate-500">{FEATURE_DICTIONARY[key]?.label || key}</span>
              <span className="font-medium text-slate-900">{formatFeatureValue(key, val)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
