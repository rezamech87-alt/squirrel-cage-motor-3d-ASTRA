import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { num } from "../i18n";
export interface Curve { key: string; name: string; color: string; dash?: string; width?: number; unit?: string; digits?: number }
/** One look for all line charts: numeric axes with labels, a legend with names, and a tooltip with units. */
export function Chart({ data, x, xLabel, curves, height = 260, yMax, yMin = 0, xMax, xMin = 0, dots = [], vlines = [], area, yLabel, xDigits = 0, yDigits = 0 }: { data: object[]; x: string; xLabel: string; yLabel?: string; curves: Curve[]; height?: number; yMax?: number; yMin?: number; xMin?: number; xMax?: number; dots?: { x: number; y: number; color: string }[]; vlines?: { x: number; label: string; color?: string }[]; area?: [number, number]; xDigits?: number; yDigits?: number }) {
  return (
    <div className="well">
      <p className="legend">{curves.map((c) => <span key={c.key}><i style={{ background: c.color }} />{c.name}</span>)}{yLabel && <span>{yLabel}</span>}</p>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 14, right: 12, bottom: 18, left: -8 }}>
          <CartesianGrid stroke="#d9dedd" />
          {area && <ReferenceArea x1={area[0]} x2={area[1]} fill="#2b9a5b" fillOpacity={0.1} />}
          <XAxis dataKey={x} type="number" domain={[xMin, xMax ?? "dataMax"]} allowDataOverflow tickFormatter={(v) => num(v, xDigits)} tick={{ fontSize: 13 }} label={{ value: xLabel, position: "insideBottom", offset: -10, fontSize: 13 }} />
          <YAxis domain={[yMin, yMax ?? "auto"]} allowDataOverflow tick={{ fontSize: 13 }} tickFormatter={(v) => num(v, yDigits)} width={56} />
          <Tooltip isAnimationActive={false} content={({ active, payload }) => active && payload?.length ? <div className="tip">{xLabel}: {num((payload[0].payload as Record<string, number>)[x], xDigits)}{curves.map((c) => { const v = (payload[0].payload as Record<string, number>)[c.key]; return v !== undefined && Number.isFinite(v) && <div key={c.key}><span style={{ color: c.color }}>■</span> {c.name}: {num(v, c.digits ?? 2)} {c.unit}</div>; })}</div> : null} />
          {vlines.map((v) => <ReferenceLine key={v.label} x={v.x} stroke={v.color ?? "#51606a"} strokeDasharray="4 4" label={{ value: v.label, position: "insideTopLeft", fontSize: 12, fill: "#51606a" }} />)}
          {curves.map((c) => <Line key={c.key} dataKey={c.key} stroke={c.color} strokeDasharray={c.dash} strokeWidth={c.width ?? 2.2} dot={false} isAnimationActive={false} />)}
          {dots.map((d, i) => <ReferenceDot key={i} x={d.x} y={d.y} r={6} fill={d.color} stroke="#fff" strokeWidth={2} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
