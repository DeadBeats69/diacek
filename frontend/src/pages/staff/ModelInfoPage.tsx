import { useEffect, useState } from 'react';
import { Cpu } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Disclaimer } from '../../components/common/Disclaimer';
import { api } from '../../services/api';
import type { ModelMetadata } from '../../types';

export function ModelInfoPage() {
  const [meta, setMeta] = useState<ModelMetadata | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getModelsMetadata()
      .then(setMeta)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Memuat informasi model...</div>;
  if (!meta) return <div className="text-sm text-rose-600">Metadata model tidak tersedia.</div>;

  const importanceData = Object.entries(meta.feature_importance_full)
    .filter(([, val]) => val > 0)
    .map(([name, val]) => ({ name, importance: Number((val * 100).toFixed(2)) }));

  const renderModelCard = (title: string, featureCount: number, m: ModelMetadata['metrics_full']) => (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-slate-900">{title}</h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {featureCount} Fitur
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-2.5">
          <span className="text-slate-500 block">Accuracy</span>
          <span className="text-base font-bold text-slate-900">{(m.accuracy * 100).toFixed(2)}%</span>
        </div>
        <div className="rounded-lg bg-slate-50 p-2.5">
          <span className="text-slate-500 block">ROC-AUC</span>
          <span className="text-base font-bold text-slate-900">{m.roc_auc.toFixed(4)}</span>
        </div>
        <div className="rounded-lg bg-slate-50 p-2.5">
          <span className="text-slate-500 block">Recall Kelas 1</span>
          <span className="text-base font-bold text-teal-700">{(m.recall_class_1 * 100).toFixed(2)}%</span>
        </div>
        <div className="rounded-lg bg-slate-50 p-2.5">
          <span className="text-slate-500 block">Precision Kelas 1</span>
          <span className="text-base font-bold text-amber-700">{(m.precision_class_1 * 100).toFixed(2)}%</span>
        </div>
        <div className="rounded-lg bg-slate-50 p-2.5">
          <span className="text-slate-500 block">F1 Kelas 1</span>
          <span className="text-base font-bold text-slate-900">{(m.f1_class_1 * 100).toFixed(2)}%</span>
        </div>
        <div className="rounded-lg bg-slate-50 p-2.5">
          <span className="text-slate-500 block">Weighted F1</span>
          <span className="text-base font-bold text-slate-900">{(m.weighted_f1 * 100).toFixed(2)}%</span>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Confusion Matrix (Test Set)</p>
        <table className="w-full border border-slate-200 text-center text-xs">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="border border-slate-200 p-1.5">Aktual \ Prediksi</th>
              <th className="border border-slate-200 p-1.5">Pred 0</th>
              <th className="border border-slate-200 p-1.5">Pred 1</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-200 bg-slate-50 p-1.5 font-medium">Aktual 0</td>
              <td className="border border-slate-200 p-1.5">{m.confusion_matrix[0][0].toLocaleString('id-ID')}</td>
              <td className="border border-slate-200 p-1.5">{m.confusion_matrix[0][1].toLocaleString('id-ID')}</td>
            </tr>
            <tr>
              <td className="border border-slate-200 bg-slate-50 p-1.5 font-medium">Aktual 1</td>
              <td className="border border-slate-200 p-1.5">{m.confusion_matrix[1][0].toLocaleString('id-ID')}</td>
              <td className="border border-slate-200 p-1.5">{m.confusion_matrix[1][1].toLocaleString('id-ID')}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Cpu className="h-6 w-6 text-teal-600" />
          Informasi &amp; Evaluasi Model
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {meta.algorithm} • Versi {meta.model_version} • Dataset: {meta.dataset.filename} ({meta.dataset.rows_clean.toLocaleString('id-ID')} baris bersih; train {meta.train_rows.toLocaleString('id-ID')} / test {meta.test_rows.toLocaleString('id-ID')})
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {renderModelCard('Model Full (decision_tree_full)', meta.full_features.length, meta.metrics_full)}
        {renderModelCard('Model Quick (decision_tree_quick)', meta.quick_features.length, meta.metrics_quick)}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Feature Importance (Model Full, %)</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={importanceData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" unit="%" tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={90} />
              <Tooltip />
              <Bar dataKey="importance" name="Importance (%)" fill="#0d9488" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950 space-y-2">
        <h2 className="font-bold">Keterbatasan Model</h2>
        <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">
          {meta.limitations.map((lim, i) => (
            <li key={i}>{lim}</li>
          ))}
        </ul>
      </div>

      <Disclaimer compact />
    </div>
  );
}
