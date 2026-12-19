import { ArrowRight, ClipboardList, ShieldCheck, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Disclaimer } from '../components/common/Disclaimer';

export function LandingPage() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 p-8 text-white shadow-lg sm:p-10">
        <div className="max-w-3xl space-y-4">
          <span className="inline-block rounded-full bg-teal-500/20 px-3 py-1 text-xs font-medium text-teal-300 ring-1 ring-teal-400/30">
            Proyek Akademik Data Mining • Decision Tree Classifier
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            DiaCek
          </h1>
          <p className="text-base leading-relaxed text-slate-200">
            Sistem skrining berbasis indikator kesehatan survei BRFSS 2015 yang mengintegrasikan model klasifikasi
            Decision Tree ke dalam aplikasi web untuk skrining mandiri dan pengelolaan skrining pasien oleh petugas.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/screening/quick"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow hover:bg-teal-400 transition"
            >
              <Zap className="h-4 w-4" />
              Mulai Skrining Cepat (5 Indikator)
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/screening/full"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/20 transition"
            >
              <ClipboardList className="h-4 w-4" />
              Skrining Lengkap (21 Indikator)
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-500 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-slate-800 transition"
            >
              <ShieldCheck className="h-4 w-4" />
              Login Petugas
            </Link>
          </div>
        </div>
      </section>

      <Disclaimer />

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
            <Zap className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Skrining Cepat (Quick Screening)</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Menggunakan 5 indikator teratas berdasarkan feature importance model baseline: Tekanan Darah Tinggi
            (HighBP), Kesehatan Umum (GenHlth), BMI, Kelompok Usia (Age), dan Kolesterol Tinggi (HighChol).
          </p>
          <Link
            to="/screening/quick"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Buka Skrining Cepat <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <ClipboardList className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Skrining Lengkap (Full Screening)</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Menggunakan seluruh 21 indikator survei BRFSS 2015 yang terbagi dalam 5 kelompok pertanyaan terstruktur.
            Data skrining mandiri tidak disimpan secara permanen ke daftar pasien.
          </p>
          <Link
            to="/screening/full"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Buka Skrining Lengkap <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
