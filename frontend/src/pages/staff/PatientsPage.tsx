import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownAZ, ArrowUpAZ, Pencil, Plus, Search, Users, X } from 'lucide-react';
import { api } from '../../services/api';
import type { Patient } from '../../types';

export function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [editName, setEditName] = useState('');
  const [editBirthDate, setEditBirthDate] = useState('');
  const [editContact, setEditContact] = useState('');
  const [sortField, setSortField] = useState<'id' | 'patient_code' | 'display_name' | 'created_at'>('id');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const loadPatients = (q = '') => {
    setLoading(true);
    api
      .listPatients(q)
      .then(setPatients)
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat pasien.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPatients();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createPatient({
        display_name: name,
        contact: contact || null,
        consent_recorded: true,
      });
      setName('');
      setContact('');
      setShowCreate(false);
      loadPatients(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah pasien.');
    }
  };

  const openEdit = (patient: Patient) => {
    setEditing(patient);
    setEditName(patient.display_name);
    setEditBirthDate(patient.birth_date || '');
    setEditContact(patient.contact || '');
    setError(null);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    try {
      await api.updatePatient(editing.id, {
        display_name: editName,
        birth_date: editBirthDate || null,
        contact: editContact || null,
      });
      setEditing(null);
      loadPatients(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui pasien.');
    }
  };

  const sortedPatients = useMemo(() => {
    return [...patients].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'id') {
        comparison = a.id - b.id;
      } else if (sortField === 'patient_code') {
        comparison = a.patient_code.localeCompare(b.patient_code, 'id', { numeric: true });
      } else if (sortField === 'display_name') {
        comparison = a.display_name.localeCompare(b.display_name, 'id');
      } else {
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [patients, sortDirection, sortField]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <Users className="h-6 w-6 text-teal-600" />
            Manajemen Pasien
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Gunakan data fiktif/kode pasien untuk demonstrasi akademik.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Pasien
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Pasien Baru</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Nama Tampilan *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama pasien"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Kontak (Opsional)</label>
              <input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Opsional"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Simpan Pasien
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') loadPatients(search);
            }}
            placeholder="Cari kode atau nama pasien..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => loadPatients(search)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cari
        </button>
        <select
          value={sortField}
          onChange={(e) => setSortField(e.target.value as typeof sortField)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          aria-label="Urutkan berdasarkan"
        >
          <option value="id">Urutkan: ID</option>
          <option value="patient_code">Urutkan: Kode Pasien</option>
          <option value="display_name">Urutkan: Nama</option>
          <option value="created_at">Urutkan: Tanggal Terdaftar</option>
        </select>
        <button
          type="button"
          onClick={() => setSortDirection((value) => (value === 'asc' ? 'desc' : 'asc'))}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {sortDirection === 'asc' ? <ArrowUpAZ className="h-4 w-4" /> : <ArrowDownAZ className="h-4 w-4" />}
          {sortDirection === 'asc' ? 'Ascending' : 'Descending'}
        </button>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-xs">
        <span className="font-medium text-slate-700">Total Data Pasien</span>
        <span className="rounded-full bg-teal-50 px-3 py-1 font-semibold text-teal-700">
          {sortedPatients.length.toLocaleString('id-ID')} record
        </span>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Memuat daftar pasien...</div>
        ) : patients.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">Belum ada data pasien.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Kode Pasien</th>
                  <th className="px-4 py-3">Nama Tampilan</th>
                  <th className="px-4 py-3">Terdaftar</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedPatients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.id}</td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                      {p.patient_code}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{p.display_name}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(p.created_at).toLocaleDateString('id-ID')}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <Link
                        to={`/staff/patients/${p.id}`}
                        className="inline-flex rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        Detail &amp; Skrining
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleUpdate}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Edit Data Pasien</h2>
                <p className="text-xs text-slate-500">
                  {editing.patient_code} • ID {editing.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Tutup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama Tampilan *</label>
                <input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Tanggal Lahir</label>
                <input
                  type="date"
                  value={editBirthDate}
                  onChange={(e) => setEditBirthDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Kontak</label>
                <input
                  value={editContact}
                  onChange={(e) => setEditContact(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
