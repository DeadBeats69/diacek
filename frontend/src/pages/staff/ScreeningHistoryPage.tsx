import { useEffect, useMemo, useState } from 'react';
import { ArrowDownAZ, ArrowUpAZ, Download, Eye, History, Search, X } from 'lucide-react';
import { api } from '../../services/api';
import type { StoredScreening } from '../../types';
import { FEATURE_DICTIONARY, formatFeatureValue } from '../../utils/dataDictionary';
import { downloadStoredScreeningPdf } from '../../utils/screeningPdf';

export function ScreeningHistoryPage() {
  const [items, setItems] = useState<StoredScreening[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [predFilter, setPredFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<StoredScreening | null>(null);
  const [sortField, setSortField] = useState<'created_at' | 'patient_name' | 'screening_type' | 'result_label' | 'model_key'>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const load = () => {
    setLoading(true);
    api
      .listScreenings({
        screening_type: typeFilter || undefined,
        prediction: predFilter || undefined,
      })
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [typeFilter, predFilter]);

  const openDetail = async (id: string) => {
    const detail = await api.getScreeningDetail(id);
    setSelected(detail);
  };

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = query
      ? items.filter((item) =>
          [
            item.patient_name,
            item.patient_code,
            item.screening_type,
            item.result_label,
            item.model_key,
            item.model_version,
            new Date(item.created_at).toLocaleString('id-ID'),
          ]
            .filter(Boolean)
            .some((value) => value!.toLowerCase().includes(query))
        )
      : items;

    return [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'created_at') {
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      } else {
        comparison = (a[sortField] || '').localeCompare(b[sortField] || '', 'id');
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [items, search, sortDirection, sortField]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <History className="h-6 w-6 text-teal-600" />
            Riwayat Skrining
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Seluruh transaksi skrining pasien tersimpan beserta versi model dan snapshot jawaban.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pasien, mode, model..."
              className="w-64 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs focus:border-teal-600 focus:outline-none"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            <option value="">Semua Mode</option>
            <option value="quick">Quick</option>
            <option value="full">Full</option>
          </select>
          <select
            value={predFilter}
            onChange={(e) => setPredFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            <option value="">Semua Kelas</option>
            <option value="0">Kelas 0</option>
            <option value="1">Kelas 1</option>
          </select>
          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value as typeof sortField)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            aria-label="Urutkan berdasarkan"
          >
            <option value="created_at">Urutkan: Waktu</option>
            <option value="patient_name">Urutkan: Pasien</option>
            <option value="screening_type">Urutkan: Mode</option>
            <option value="result_label">Urutkan: Klasifikasi</option>
            <option value="model_key">Urutkan: Model</option>
          </select>
          <button
            type="button"
            onClick={() => setSortDirection((value) => (value === 'asc' ? 'desc' : 'asc'))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {sortDirection === 'asc' ? <ArrowUpAZ className="h-4 w-4" /> : <ArrowDownAZ className="h-4 w-4" />}
            {sortDirection === 'asc' ? 'Ascending' : 'Descending'}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-xs">
        <span className="font-medium text-slate-700">Total Riwayat Skrining</span>
        <span className="rounded-full bg-teal-50 px-3 py-1 font-semibold text-teal-700">
          {filteredItems.length.toLocaleString('id-ID')} record
        </span>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Memuat riwayat skrining...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">Belum ada riwayat skrining.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Pasien</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Klasifikasi</th>
                  <th className="px-4 py-3">Model</th>
                  <th className="px-4 py-3 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(s.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {s.patient_name || '-'} ({s.patient_code || '-'})
                    </td>
                    <td className="px-4 py-3 capitalize">{s.screening_type}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          s.prediction === 1 ? 'bg-amber-100 text-amber-900' : 'bg-teal-100 text-teal-900'
                        }`}
                      >
                        {s.result_label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {s.model_key} v{s.model_version}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(s.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" /> Lihat
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Detail Skrining</h2>
                <p className="text-xs text-slate-500">
                  {selected.patient_name} ({selected.patient_code}) • {new Date(selected.created_at).toLocaleString('id-ID')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
              <div><strong>Mode:</strong> {selected.screening_type}</div>
              <div><strong>Klasifikasi:</strong> {selected.result_label}</div>
              <div><strong>Model:</strong> {selected.model_key} v{selected.model_version}</div>
              <div><strong>Catatan:</strong> {selected.notes || '-'}</div>
            </div>

            <button
              type="button"
              onClick={() => downloadStoredScreeningPdf(selected)}
              disabled={!selected.answers}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Unduh Ringkasan PDF
            </button>

            {selected.answers && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Snapshot Jawaban
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Object.entries(selected.answers).map(([k, v]) => (
                    <div key={k} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
                      <span className="block text-slate-500">{FEATURE_DICTIONARY[k]?.label || k}</span>
                      <span className="font-medium text-slate-900">{formatFeatureValue(k, v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
