import React, { useState, useEffect, createContext, useContext } from 'react';
import { Check, Square, CheckSquare, ExternalLink } from 'lucide-react';

export interface WarHostContextValue {
  navigateTab?: (tab: string) => void;
  openPaper?: (id: string, mode?: 'app' | 'source') => void;
}

const WarHostContext = createContext<WarHostContextValue>({});

export const WarHostProvider: React.FC<{ value: WarHostContextValue; children: React.ReactNode }> = ({ value, children }) => (
  <WarHostContext.Provider value={value}>{children}</WarHostContext.Provider>
);

export function useWarHost(): WarHostContextValue {
  return useContext(WarHostContext);
}

export const WarModuleButton: React.FC<{ tab: string; label: string }> = ({ tab, label }) => {
  const { navigateTab } = useWarHost();
  if (!navigateTab) return null;
  return (
    <button
      type="button"
      onClick={() => navigateTab(tab)}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#30363D] bg-[#0d1117] hover:bg-[#21262D] hover:border-blue-500/60 text-xs text-blue-400 hover:text-blue-300 transition-colors cursor-pointer whitespace-nowrap"
    >
      <span>{label}</span>
      <ExternalLink className="w-3 h-3" />
    </button>
  );
};

export function useLocalStorageState<T>(key: string, defaultValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) return JSON.parse(saved) as T;
    } catch {}
    return defaultValue;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);

  return [value, setValue];
}

export const WarMetricStrip: React.FC<{
  items: Array<{ label: string; value: string; note?: string; tone?: 'default' | 'positive' | 'warning' | 'danger' }>;
}> = ({ items }) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
    {items.map((item) => {
      const toneColor =
        item.tone === 'positive'
          ? 'text-emerald-400'
          : item.tone === 'warning'
            ? 'text-amber-400'
            : item.tone === 'danger'
              ? 'text-rose-400'
              : 'text-slate-100';
      return (
        <div key={item.label} className="bg-[#0d1117] border border-[#30363D] rounded-lg px-4 py-3">
          <p className="text-xs text-[#8B949E] truncate">{item.label}</p>
          <p className={`text-xl font-semibold tabular-nums mt-1 ${toneColor}`}>{item.value}</p>
          {item.note && <p className="text-xs text-[#6E7681] mt-0.5 truncate">{item.note}</p>}
        </div>
      );
    })}
  </div>
);

export const WarSection: React.FC<{
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, right, children }) => (
  <section className="space-y-3 pt-2">
    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#21262D]">
      <div>
        <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
        {subtitle && <p className="text-xs text-[#8B949E] mt-0.5">{subtitle}</p>}
      </div>
      {right}
    </div>
    {children}
  </section>
);

export const WarNotice: React.FC<{
  tone?: 'neutral' | 'warning' | 'danger' | 'positive';
  title?: string;
  children: React.ReactNode;
}> = ({ tone = 'neutral', title, children }) => {
  const styles =
    tone === 'warning'
      ? 'bg-amber-950/20 border-amber-500/30 text-amber-200/90'
      : tone === 'danger'
        ? 'bg-rose-950/20 border-rose-500/30 text-rose-200/90'
        : tone === 'positive'
          ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200/90'
          : 'bg-[#0d1117] border-[#30363D] text-[#C9D1D9]';

  return (
    <div className={`rounded-lg border px-4 py-3 text-xs leading-relaxed ${styles}`}>
      {title && <span className="font-semibold text-slate-100 mr-1.5">{title}</span>}
      {children}
    </div>
  );
};

export const WarFilterTabs: React.FC<{
  options: Array<{ value: string; label: string; count?: number }>;
  value: string;
  onChange: (next: string) => void;
}> = ({ options, value, onChange }) => (
  <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#0d1117] border border-[#30363D] rounded-lg">
    {options.map((opt) => {
      const active = value === opt.value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            active
              ? 'bg-[#21262D] text-white'
              : 'text-[#8B949E] hover:text-slate-200'
          }`}
        >
          <span>{opt.label}</span>
          {typeof opt.count === 'number' && (
            <span className="ml-1.5 text-[#6E7681] tabular-nums">{opt.count}</span>
          )}
        </button>
      );
    })}
  </div>
);

export const WarChecklist: React.FC<{
  storageKey: string;
  items: Array<{ id: string; title: string; detail: string; tag?: string }>;
  onProgressChange?: (done: number, total: number) => void;
}> = ({ storageKey, items, onProgressChange }) => {
  const [checked, setChecked] = useLocalStorageState<Record<string, boolean>>(storageKey, {});

  const doneCount = items.filter((item) => Boolean(checked[item.id])).length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  useEffect(() => {
    if (onProgressChange) onProgressChange(doneCount, items.length);
  }, [doneCount, items.length, onProgressChange]);

  const toggle = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4 text-xs">
        <span className="text-[#8B949E] tabular-nums">
          {doneCount} of {items.length} verified ({pct}%)
        </span>
        {doneCount > 0 && (
          <button
            type="button"
            onClick={() => setChecked({})}
            className="text-xs text-[#8B949E] hover:text-white transition-colors cursor-pointer"
          >
            Reset checklist
          </button>
        )}
      </div>
      <div className="h-1.5 w-full bg-[#0d1117] border border-[#21262D] rounded-full overflow-hidden">
        <div
          className="h-full bg-emerald-500 transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="divide-y divide-[#21262D] border border-[#30363D] rounded-lg bg-[#0d1117]">
        {items.map((item) => {
          const isDone = Boolean(checked[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggle(item.id)}
              className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[#161B22] transition-colors cursor-pointer"
            >
              <span className={`mt-0.5 shrink-0 ${isDone ? 'text-emerald-400' : 'text-[#6E7681]'}`}>
                {isDone ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
              </span>
              <span className="flex-1 min-w-0">
                <span className="flex flex-wrap items-baseline gap-2">
                  <span className={`text-sm font-medium ${isDone ? 'text-emerald-300 line-through decoration-emerald-500/40' : 'text-slate-100'}`}>
                    {item.title}
                  </span>
                  {item.tag && <span className="text-xs text-[#6E7681]">{item.tag}</span>}
                </span>
                <span className="block text-xs text-[#8B949E] mt-0.5 leading-relaxed">{item.detail}</span>
              </span>
              {isDone && (
                <span className="text-xs text-emerald-400 shrink-0 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Done</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const WarDataTable: React.FC<{
  columns: Array<{ key: string; label: string; align?: 'left' | 'right' }>;
  rows: Array<Record<string, React.ReactNode>>;
  emptyText?: string;
}> = ({ columns, rows, emptyText = 'No matching entries found.' }) => (
  <div className="overflow-x-auto border border-[#30363D] rounded-lg bg-[#0d1117]">
    <table className="w-full text-left border-collapse text-xs">
      <thead>
        <tr className="border-b border-[#30363D] bg-[#161B22]">
          {columns.map((col) => (
            <th
              key={col.key}
              className={`px-3.5 py-2.5 font-semibold text-[#C9D1D9] whitespace-nowrap ${
                col.align === 'right' ? 'text-right' : 'text-left'
              }`}
            >
              {col.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-[#21262D]">
        {rows.length === 0 ? (
          <tr>
            <td colSpan={columns.length} className="px-4 py-6 text-center text-[#8B949E]">
              {emptyText}
            </td>
          </tr>
        ) : (
          rows.map((row, idx) => (
            <tr key={idx} className="hover:bg-[#161B22]/70 transition-colors">
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-3.5 py-2.5 text-[#C9D1D9] align-top leading-relaxed ${
                    col.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                  }`}
                >
                  {row[col.key]}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);
