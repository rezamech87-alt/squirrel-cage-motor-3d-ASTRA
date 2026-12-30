import { useId } from "react";
import { num } from "../i18n";
export function Slider({ label, value, min, max, step = 1, unit = "", digits, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; digits?: number; onChange: (x: number) => void }) {
  const id = useId(), d = digits ?? (step < 0.1 ? 2 : step < 1 ? 1 : 0), text = num(value, d) + (unit && " " + unit);
  return <div className="slider"><label htmlFor={id}>{label}</label><output htmlFor={id}>{text}</output><input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={(e) => onChange(parseFloat(e.target.value))} /></div>;
}
export const Check = ({ label, on, onChange }: { label: string; on: boolean; onChange: (x: boolean) => void }) => <label className="check"><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />{label}</label>;
export const Seg = <T extends string | number>({ value, options, onChange, label }: { value: T; options: [T, React.ReactNode][]; onChange: (x: T) => void; label: string }) => (
  <div className="seg" role="group" aria-label={label}>{options.map(([v, n]) => <button key={v} type="button" className="btn" aria-pressed={v === value} onClick={() => onChange(v)}>{n}</button>)}</div>
);
export const Tabs = <T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (x: T) => void; label: string }) => (
  <div className="tabs" role="tablist" aria-label={label}>{options.map(([v, n]) => <button key={v} type="button" role="tab" aria-selected={v === value} onClick={() => onChange(v)}>{n}</button>)}</div>
);
export const KV = ({ rows }: { rows: ([React.ReactNode, React.ReactNode] | false)[] }) => <dl className="kv">{rows.map((r, i) => r && <div key={i} style={{ display: "contents" }}><dt>{r[0]}</dt><dd>{r[1]}</dd></div>)}</dl>;
export const Formula = ({ children }: { children: React.ReactNode }) => <div className="formula">{children}</div>;
export const PageHead = ({ title, children }: { title: string; children?: React.ReactNode }) => <header className="stack" style={{ marginBottom: 18 }}><h1>{title}</h1>{children && <p className="note" style={{ fontSize: 15.5 }}>{children}</p>}</header>;
