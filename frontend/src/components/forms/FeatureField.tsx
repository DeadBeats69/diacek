import type { FeatureDefinition } from '../../utils/dataDictionary';

interface FeatureFieldProps {
  feature: FeatureDefinition;
  value: number | undefined;
  onChange: (val: number) => void;
  error?: string;
}

export function FeatureField({ feature, value, onChange, error }: FeatureFieldProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="mb-2 flex items-start justify-between gap-2">
        <label className="text-sm font-semibold text-slate-900">
          {feature.label}{' '}
          <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-normal text-slate-500">
            {feature.key}
          </span>
        </label>
      </div>
      <p className="mb-3 text-sm text-slate-600">{feature.question}</p>

      {feature.type === 'binary' && feature.options ? (
        <div className="grid grid-cols-2 gap-2.5">
          {feature.options.map((opt) => {
            const selected = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange(opt.value)}
                className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                  selected
                    ? 'border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      ) : feature.type === 'select' && feature.options ? (
        <select
          value={value ?? ''}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        >
          <option value="" disabled>
            -- Pilih salah satu --
          </option>
          {feature.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="number"
          step={feature.type === 'integer' ? 1 : 0.1}
          min={feature.min}
          max={feature.max}
          value={value ?? ''}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (!Number.isNaN(parsed)) onChange(parsed);
          }}
          placeholder={`Rentang ${feature.min} - ${feature.max}`}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        />
      )}

      {feature.helper && <p className="mt-2 text-xs text-slate-500">{feature.helper}</p>}
      {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
