export interface FeatureOption {
  value: number;
  label: string;
}

export interface FeatureDefinition {
  key: string;
  label: string;
  question: string;
  helper?: string;
  type: 'binary' | 'select' | 'number' | 'integer';
  min?: number;
  max?: number;
  options?: FeatureOption[];
  group:
    | 'kondisi_kesehatan'
    | 'riwayat_kesehatan'
    | 'aktivitas_kebiasaan'
    | 'akses_layanan'
    | 'kondisi_umum_demografi';
}

export const QUICK_FEATURE_KEYS = ['HighBP', 'GenHlth', 'BMI', 'Age', 'HighChol'] as const;

export const FULL_GROUPS: Array<{
  id: FeatureDefinition['group'];
  title: string;
  description: string;
}> = [
  {
    id: 'kondisi_kesehatan',
    title: '1. Kondisi Kesehatan Utama',
    description: 'Indikator tekanan darah, kolesterol, dan indeks massa tubuh (BMI).',
  },
  {
    id: 'riwayat_kesehatan',
    title: '2. Riwayat Kesehatan',
    description: 'Riwayat merokok, stroke, penyakit jantung, serta mobilitas fisik.',
  },
  {
    id: 'aktivitas_kebiasaan',
    title: '3. Aktivitas & Kebiasaan Harian',
    description: 'Aktivitas fisik, pola konsumsi buah dan sayur, serta konsumsi alkohol.',
  },
  {
    id: 'akses_layanan',
    title: '4. Akses Layanan Kesehatan',
    description: 'Kepemilikan jaminan kesehatan dan kendala biaya berobat.',
  },
  {
    id: 'kondisi_umum_demografi',
    title: '5. Kondisi Umum & Demografi',
    description: 'Penilaian kesehatan umum, hari kurang sehat, serta kelompok usia dan demografi.',
  },
];

export const FEATURE_DICTIONARY: Record<string, FeatureDefinition> = {
  HighBP: {
    key: 'HighBP',
    label: 'Tekanan Darah Tinggi',
    question: 'Apakah Anda pernah diberi tahu memiliki tekanan darah tinggi?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'kondisi_kesehatan',
  },
  HighChol: {
    key: 'HighChol',
    label: 'Kolesterol Tinggi',
    question: 'Apakah Anda pernah diberi tahu memiliki kadar kolesterol tinggi?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'kondisi_kesehatan',
  },
  CholCheck: {
    key: 'CholCheck',
    label: 'Pemeriksaan Kolesterol (5 Tahun Terakhir)',
    question: 'Apakah Anda pernah melakukan pemeriksaan kolesterol dalam 5 tahun terakhir?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'kondisi_kesehatan',
  },
  BMI: {
    key: 'BMI',
    label: 'Indeks Massa Tubuh (BMI)',
    question: 'Masukkan nilai BMI Anda (rentang valid dataset: 12 – 98).',
    helper: 'BMI = berat badan (kg) / (tinggi badan (m))². Contoh: 70 kg dan 1,70 m → 24,2.',
    type: 'number',
    min: 12,
    max: 98,
    group: 'kondisi_kesehatan',
  },
  Smoker: {
    key: 'Smoker',
    label: 'Riwayat Merokok',
    question: 'Apakah Anda pernah merokok minimal 100 batang seumur hidup?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'riwayat_kesehatan',
  },
  Stroke: {
    key: 'Stroke',
    label: 'Riwayat Stroke',
    question: 'Apakah Anda pernah diberi tahu mengalami stroke?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'riwayat_kesehatan',
  },
  HeartDiseaseorAttack: {
    key: 'HeartDiseaseorAttack',
    label: 'Penyakit Jantung / Serangan Jantung',
    question: 'Apakah Anda pernah mengalami penyakit jantung koroner atau serangan jantung?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'riwayat_kesehatan',
  },
  DiffWalk: {
    key: 'DiffWalk',
    label: 'Kesulitan Berjalan',
    question: 'Apakah Anda mengalami kesulitan serius saat berjalan atau menaiki tangga?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'riwayat_kesehatan',
  },
  PhysActivity: {
    key: 'PhysActivity',
    label: 'Aktivitas Fisik',
    question: 'Apakah Anda melakukan aktivitas fisik atau olahraga dalam 30 hari terakhir?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'aktivitas_kebiasaan',
  },
  Fruits: {
    key: 'Fruits',
    label: 'Konsumsi Buah Harian',
    question: 'Apakah Anda mengonsumsi buah minimal 1 kali per hari?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'aktivitas_kebiasaan',
  },
  Veggies: {
    key: 'Veggies',
    label: 'Konsumsi Sayuran Harian',
    question: 'Apakah Anda mengonsumsi sayuran minimal 1 kali per hari?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'aktivitas_kebiasaan',
  },
  HvyAlcoholConsump: {
    key: 'HvyAlcoholConsump',
    label: 'Konsumsi Alkohol Berat',
    question: 'Apakah Anda termasuk konsumen alkohol berat menurut definisi survei BRFSS?',
    helper: 'Definisi survei: pria > 14 minuman/minggu atau wanita > 7 minuman/minggu.',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'aktivitas_kebiasaan',
  },
  AnyHealthcare: {
    key: 'AnyHealthcare',
    label: 'Jaminan Layanan Kesehatan',
    question: 'Apakah Anda memiliki jaminan atau akses layanan kesehatan?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'akses_layanan',
  },
  NoDocbcCost: {
    key: 'NoDocbcCost',
    label: 'Kendala Biaya ke Dokter',
    question: 'Dalam 12 bulan terakhir, pernahkah Anda tidak berobat karena kendala biaya?',
    type: 'binary',
    options: [
      { value: 0, label: 'Tidak' },
      { value: 1, label: 'Ya' },
    ],
    group: 'akses_layanan',
  },
  GenHlth: {
    key: 'GenHlth',
    label: 'Penilaian Kesehatan Umum',
    question: 'Bagaimana Anda menilai kondisi kesehatan Anda secara umum?',
    helper: 'Skala 1 (Sangat Baik) hingga 5 (Buruk).',
    type: 'select',
    options: [
      { value: 1, label: '1 — Sangat Baik (Excellent)' },
      { value: 2, label: '2 — Baik Sekali (Very Good)' },
      { value: 3, label: '3 — Baik (Good)' },
      { value: 4, label: '4 — Cukup (Fair)' },
      { value: 5, label: '5 — Buruk (Poor)' },
    ],
    group: 'kondisi_umum_demografi',
  },
  MentHlth: {
    key: 'MentHlth',
    label: 'Hari Kesehatan Mental Tidak Baik',
    question: 'Dalam 30 hari terakhir, berapa hari kesehatan mental Anda terasa tidak baik? (0–30)',
    helper: 'Meliputi stres, depresi, atau masalah emosional.',
    type: 'integer',
    min: 0,
    max: 30,
    group: 'kondisi_umum_demografi',
  },
  PhysHlth: {
    key: 'PhysHlth',
    label: 'Hari Kesehatan Fisik Tidak Baik',
    question: 'Dalam 30 hari terakhir, berapa hari kesehatan fisik Anda terasa tidak baik? (0–30)',
    helper: 'Meliputi sakit fisik atau cedera.',
    type: 'integer',
    min: 0,
    max: 30,
    group: 'kondisi_umum_demografi',
  },
  Sex: {
    key: 'Sex',
    label: 'Jenis Kelamin',
    question: 'Pilih jenis kelamin sesuai pengkodean dataset BRFSS 2015.',
    type: 'binary',
    options: [
      { value: 0, label: 'Perempuan' },
      { value: 1, label: 'Laki-laki' },
    ],
    group: 'kondisi_umum_demografi',
  },
  Age: {
    key: 'Age',
    label: 'Kelompok Usia (18+ Tahun)',
    question: 'Pilih kelompok usia Anda.',
    helper: 'Model hanya dilatih untuk responden dewasa (18 tahun ke atas).',
    type: 'select',
    options: [
      { value: 1, label: '18 – 24 tahun' },
      { value: 2, label: '25 – 29 tahun' },
      { value: 3, label: '30 – 34 tahun' },
      { value: 4, label: '35 – 39 tahun' },
      { value: 5, label: '40 – 44 tahun' },
      { value: 6, label: '45 – 49 tahun' },
      { value: 7, label: '50 – 54 tahun' },
      { value: 8, label: '55 – 59 tahun' },
      { value: 9, label: '60 – 64 tahun' },
      { value: 10, label: '65 – 69 tahun' },
      { value: 11, label: '70 – 74 tahun' },
      { value: 12, label: '75 – 79 tahun' },
      { value: 13, label: '80 tahun atau lebih' },
    ],
    group: 'kondisi_umum_demografi',
  },
  Education: {
    key: 'Education',
    label: 'Tingkat Pendidikan',
    question: 'Pilih tingkat pendidikan terakhir.',
    type: 'select',
    options: [
      { value: 1, label: 'Tidak pernah sekolah / TK' },
      { value: 2, label: 'SD / Kelas 1–8' },
      { value: 3, label: 'SMP / Kelas 9–11' },
      { value: 4, label: 'Tamat SMA / sederajat' },
      { value: 5, label: 'Sebagian kuliah / pendidikan teknis' },
      { value: 6, label: 'Lulus kuliah 4 tahun atau lebih' },
    ],
    group: 'kondisi_umum_demografi',
  },
  Income: {
    key: 'Income',
    label: 'Kategori Pendapatan Rumah Tangga',
    question: 'Pilih kategori pendapatan tahunan rumah tangga (skala survei BRFSS 2015).',
    type: 'select',
    options: [
      { value: 1, label: '< US$10.000' },
      { value: 2, label: 'US$10.000 – < US$15.000' },
      { value: 3, label: 'US$15.000 – < US$20.000' },
      { value: 4, label: 'US$20.000 – < US$25.000' },
      { value: 5, label: 'US$25.000 – < US$35.000' },
      { value: 6, label: 'US$35.000 – < US$50.000' },
      { value: 7, label: 'US$50.000 – < US$75.000' },
      { value: 8, label: 'US$75.000 atau lebih' },
    ],
    group: 'kondisi_umum_demografi',
  },
};

export function formatFeatureValue(key: string, value: number): string {
  const def = FEATURE_DICTIONARY[key];
  if (!def) return String(value);
  if (def.options) {
    const match = def.options.find((o) => o.value === value);
    if (match) return match.label;
  }
  return String(value);
}
