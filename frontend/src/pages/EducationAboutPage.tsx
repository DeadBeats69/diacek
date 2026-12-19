import { BookOpen, Info } from 'lucide-react';
import { Disclaimer } from '../components/common/Disclaimer';

export function EducationPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-2.5">
        <BookOpen className="h-6 w-6 text-teal-600" />
        <h1 className="text-2xl font-bold text-slate-900">Informasi Edukasi Umum</h1>
      </div>

      <Disclaimer />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">Indikator Kesehatan pada Survei BRFSS 2015</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Dataset BRFSS (Behavioral Risk Factor Surveillance System) 2015 mengumpulkan jawaban survei kesehatan
            penduduk dewasa di Amerika Serikat, mencakup tekanan darah tinggi, kolesterol, BMI, aktivitas fisik,
            pola makan, serta penilaian kesehatan umum.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">Kapan Harus Berkonsultasi ke Tenaga Medis?</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Pemeriksaan gula darah puasa, HbA1c, atau tes toleransi glukosa oral di fasilitas kesehatan adalah metode
            resmi untuk evaluasi medis. Aplikasi ini tidak menggantikan pemeriksaan laboratorium atau konsultasi dokter.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-2.5">
        <Info className="h-6 w-6 text-teal-600" />
        <h1 className="text-2xl font-bold text-slate-900">Tentang Sistem &amp; Model Decision Tree</h1>
      </div>

      <Disclaimer />

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>
          <strong>DiaCek</strong> adalah prototipe akademik yang mengimplementasikan
          algoritma <em>Decision Tree Classifier</em> (<code className="rounded bg-slate-100 px-1.5 py-0.5">max_depth=5</code>,{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">class_weight="balanced"</code>) menggunakan dua kontrak model terpisah:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Model Full (21 Fitur):</strong> Menggunakan seluruh 21 indikator survei BRFSS 2015.
          </li>
          <li>
            <strong>Model Quick (5 Fitur):</strong> Menggunakan 5 fitur teratas berdasarkan <em>feature importance</em>{' '}
            pada training split: <code className="rounded bg-slate-100 px-1">HighBP</code>,{' '}
            <code className="rounded bg-slate-100 px-1">GenHlth</code>,{' '}
            <code className="rounded bg-slate-100 px-1">BMI</code>,{' '}
            <code className="rounded bg-slate-100 px-1">Age</code>, dan{' '}
            <code className="rounded bg-slate-100 px-1">HighChol</code>.
          </li>
        </ul>
        <p>
          Target <code className="rounded bg-slate-100 px-1">Diabetes_binary</code> merepresentasikan pengelompokan
          status pada data survei cross-sectional BRFSS 2015, bukan prediksi prospektif kejadian diabetes di masa depan.
        </p>
      </div>
    </div>
  );
}
