import { jsPDF } from 'jspdf';
import type { PredictResponse, StoredScreening } from '../types';
import { FEATURE_DICTIONARY, formatFeatureValue } from './dataDictionary';

interface ScreeningPdfOptions {
  result: PredictResponse;
  submittedFeatures: Record<string, number>;
  patientLabel?: string;
}

const PAGE_MARGIN = 18;
const PAGE_WIDTH = 210;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;

function normalizePdfText(value: string): string {
  return value
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

export function downloadScreeningPdf({
  result,
  submittedFeatures,
  patientLabel,
}: ScreeningPdfOptions): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const isClassOne = result.prediction === 1;
  let y = PAGE_MARGIN;

  const ensureSpace = (requiredHeight: number) => {
    if (y + requiredHeight <= 280) return;
    doc.addPage();
    y = PAGE_MARGIN;
  };

  const writeText = (text: string, options?: { fontSize?: number; bold?: boolean; color?: [number, number, number] }) => {
    const fontSize = options?.fontSize ?? 10;
    const lines = doc.splitTextToSize(normalizePdfText(text), CONTENT_WIDTH) as string[];
    ensureSpace(lines.length * (fontSize * 0.35 + 2));
    doc.setFont('helvetica', options?.bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...(options?.color ?? [30, 41, 59]));
    doc.text(lines, PAGE_MARGIN, y);
    y += lines.length * (fontSize * 0.35 + 2);
  };

  const writeSectionTitle = (title: string) => {
    ensureSpace(14);
    y += 4;
    doc.setFillColor(15, 118, 110);
    doc.rect(PAGE_MARGIN, y - 5, CONTENT_WIDTH, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(normalizePdfText(title), PAGE_MARGIN + 3, y);
    y += 8;
  };

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, PAGE_WIDTH, 38, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('Ringkasan Hasil Skrining', PAGE_MARGIN, 17);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Prototipe Akademik - DiaCek', PAGE_MARGIN, 27);
  y = 48;

  writeText(
    isClassOne
      ? 'Terindikasi pada Kelompok Positif (Kelas 1 menurut Model/Dataset)'
      : 'Tidak Terindikasi pada Kelompok Positif (Kelas 0 menurut Model/Dataset)',
    { fontSize: 14, bold: true, color: isClassOne ? [146, 64, 14] : [15, 118, 110] }
  );
  y += 3;

  writeSectionTitle('Informasi Hasil');
  writeText(`Waktu: ${new Date(result.created_at).toLocaleString('id-ID')}`);
  writeText(`Pasien: ${patientLabel || 'Skrining mandiri (tidak disimpan)'}`);
  writeText(`Tipe skrining: ${result.screening_type === 'quick' ? 'Quick (5 indikator)' : 'Full (21 indikator)'}`);
  writeText(`Model: ${result.model.key} (v${result.model.version})`);
  writeText(`Klasifikasi: ${result.label} (Kelas ${result.prediction})`);

  // writeSectionTitle('Jalur Keputusan Pohon');
  // if (result.decision_path.length === 0) {
  //   writeText('Jalur keputusan tidak tersedia untuk hasil yang disimpan.');
  // } else {
  //   result.decision_path.forEach((step, index) => {
  //     writeText(`${index + 1}. ${step}`);
  //   });
  // }

  writeSectionTitle('Ringkasan Input');
  Object.entries(submittedFeatures).forEach(([key, value]) => {
    const label = FEATURE_DICTIONARY[key]?.label || key;
    writeText(`${label} (${key}): ${formatFeatureValue(key, value)}`);
  });

  writeSectionTitle('Peringatan');
  writeText(result.disclaimer, { fontSize: 9 });

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Halaman ${page} dari ${pageCount}`, PAGE_MARGIN, 290);
  }

  doc.setProperties({
    title: 'Ringkasan Hasil Skrining',
    subject: 'Hasil skrining risiko diabetes',
    author: 'DiaCek',
  });

  doc.save(`hasil-skrining-${result.screening_type}-${Date.now()}.pdf`);
}

export function downloadStoredScreeningPdf(screening: StoredScreening): void {
  if (!screening.answers) return;

  downloadScreeningPdf({
    result: {
      prediction: screening.prediction,
      label: screening.prediction === 1 ? 'class_1' : 'class_0',
      screening_type: screening.screening_type,
      model: {
        key: screening.model_key,
        version: screening.model_version,
      },
      created_at: screening.created_at,
      decision_path: [],
      disclaimer: screening.disclaimer,
    },
    submittedFeatures: screening.answers,
    patientLabel:
      screening.patient_name && screening.patient_code
        ? `${screening.patient_name} (${screening.patient_code})`
        : undefined,
  });
}
