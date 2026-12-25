'use client';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDay } from '@/lib/dates';
import { nf } from '@/lib/units';

const axis = { tickLine: false, axisLine: false, tick: { fill: 'var(--color-muted)', fontSize: 12 } };
function Tip({ active, payload, unit }) {
  if (!active || !payload?.length) return null;
  const { day, value } = payload[0].payload;
  return <div className="rounded-xl bg-ink px-3 py-2 text-sm text-white shadow-lift"><p>{formatDay(day, { weekday: 'short', day: 'numeric', month: 'short' })}</p><p className="tnum font-bold">{value == null ? 'Nothing logged' : `${nf(value, 1)} ${unit}`}</p></div>;
}
/** One series per chart. `data` is [{day, value}], and the same numbers are available as a table. */
export function DayChart({ data, unit, color = 'var(--color-leaf)', goal, type = 'bar', label }) {
  const [table, setTable] = useState(false);
  const short = (d) => formatDay(d, data.length > 8 || type === 'line' ? { day: 'numeric', month: 'short' } : { weekday: 'short' });
  const Chart = type === 'bar' ? BarChart : LineChart;
  return (
    <figure>
      {table ? (
        <div className="max-h-56 overflow-y-auto"><table className="tnum w-full text-sm"><caption className="sr-only">{label}</caption><tbody>{data.map((d, i) => <tr key={d.id ?? `${d.day}${i}`} className="border-b border-line last:border-0"><th scope="row" className="py-1.5 text-left font-medium">{formatDay(d.day, { weekday: 'short', day: 'numeric', month: 'short' })}</th><td className="text-right">{d.value == null ? '–' : `${nf(d.value, 1)} ${unit}`}</td></tr>)}</tbody></table></div>
      ) : (
        <div className="h-48" role="img" aria-label={label}>
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 192 }}>
            <Chart data={data} margin={{ top: 12, right: 8, left: -8, bottom: 0 }} accessibilityLayer>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis interval={type === 'bar' && data.length < 9 ? 0 : 'preserveStart'} dataKey="day" tickFormatter={short} {...axis} minTickGap={type === 'bar' && data.length < 9 ? 0 : 16} />
              <YAxis {...axis} width={48} tickFormatter={(v) => nf(v, 1)} domain={type === 'line' ? ['auto', 'auto'] : [0, goal ? (m) => Math.max(m, goal) : 'auto']} tickCount={5} />
              <Tooltip content={<Tip unit={unit} />} cursor={type === 'bar' ? { fill: 'var(--color-sunk)' } : { stroke: 'var(--color-edge)' }} />
              {goal && <ReferenceLine y={goal} stroke="var(--color-muted)" strokeDasharray="4 4" label={{ value: 'Goal', position: 'insideTopRight', fill: 'var(--color-muted)', fontSize: 12 }} />}
              {type === 'bar' ? <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} /> : <Line dataKey="value" stroke={color} strokeWidth={2} dot={{ r: 4, fill: color, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false} type="linear" />}
            </Chart>
          </ResponsiveContainer>
        </div>
      )}
      <button type="button" onClick={() => setTable(!table)} className="mt-1 min-h-11 text-sm font-bold text-leaf-deep hover:underline">{table ? 'Show chart' : 'Show as table'}</button>
    </figure>
  );
}
