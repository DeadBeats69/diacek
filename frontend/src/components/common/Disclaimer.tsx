import { AlertTriangle } from 'lucide-react';

interface DisclaimerProps {
  compact?: boolean;
  text?: string;
}

export function Disclaimer({ compact = false, text }: DisclaimerProps) {
  return (
    <div
      role="note"
      className={`rounded-xl border border-amber-300 bg-amber-50 text-amber-950 ${
        compact ? 'p-3 text-xs' : 'p-4 text-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="space-y-1">
          <p className="font-semibold">Peringatan Akademik &amp; Batasan Model</p>
          <p className="leading-relaxed">
            {text ||
              'Aplikasi ini adalah prototipe akademik berbasis Decision Tree pada data survei BRFSS 2015, bukan alat diagnosis medis, bukan prediksi kejadian diabetes di masa depan, dan bukan pengganti konsultasi dokter atau pemeriksaan laboratorium.'}
          </p>
        </div>
      </div>
    </div>
  );
}
