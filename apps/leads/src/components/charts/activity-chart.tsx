"use client";

import { Table2 } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";

export type ActivityPoint = { day: string; calls: number; messages: number; other: number };

const SERIES = [
  { key: "calls", label: "Appels", color: "var(--color-series-1)" },
  { key: "messages", label: "Messages", color: "var(--color-series-2)" },
  { key: "other", label: "Autres (rendez-vous, notes…)", color: "var(--color-series-3)" },
] as const;

const dayFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

function TooltipBox({ active, payload, label }: { active?: boolean; payload?: Array<{ dataKey?: string | number; value?: number }>; label?: string }) {
  if (!active || !payload?.length || !label) return null;
  const total = payload.reduce((a, p) => a + (p.value ?? 0), 0);
  return (
    <div className="rounded-lg border border-line-strong bg-elevated px-3 py-2 text-xs shadow-pop">
      <p className="mb-1 font-medium text-fg">{dayFmt.format(new Date(label))}</p>
      {SERIES.map((s) => {
        const v = payload.find((p) => p.dataKey === s.key)?.value ?? 0;
        return (
          <p key={s.key} className="flex items-center gap-2 text-muted">
            <span className="size-2 rounded-sm" style={{ background: s.color }} />
            <span className="flex-1">{s.label}</span>
            <span className="tabular text-fg">{v}</span>
          </p>
        );
      })}
      <p className="mt-1 border-t border-line pt-1 text-muted">
        Total <span className="tabular float-right text-fg">{total}</span>
      </p>
    </div>
  );
}

/** Activité commerciale par jour (interactions réellement enregistrées), empilée par type. */
export function ActivityChart({ data }: { data: ActivityPoint[] }) {
  const [table, setTable] = useState(false);
  const total = data.reduce((a, d) => a + d.calls + d.messages + d.other, 0);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
        <Button variant="ghost" size="sm" className="ml-auto h-6 px-1.5 text-xs" onClick={() => setTable((t) => !t)} aria-pressed={table}>
          <Table2 className="size-3.5" />
          {table ? "Graphique" : "Tableau"}
        </Button>
      </div>
      {table ? (
        <div className="max-h-56 overflow-auto rounded-lg border border-line">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-elevated text-left text-muted">
              <tr>
                <th className="px-3 py-1.5 font-medium">Jour</th>
                {SERIES.map((s) => (
                  <th key={s.key} className="px-3 py-1.5 text-right font-medium">{s.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular">
              {data.filter((d) => d.calls + d.messages + d.other > 0).map((d) => (
                <tr key={d.day} className="border-t border-line">
                  <td className="px-3 py-1.5 text-muted">{dayFmt.format(new Date(d.day))}</td>
                  <td className="px-3 py-1.5 text-right">{d.calls}</td>
                  <td className="px-3 py-1.5 text-right">{d.messages}</td>
                  <td className="px-3 py-1.5 text-right">{d.other}</td>
                </tr>
              ))}
              {total === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-4 text-center text-subtle">Aucune interaction sur la période.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative h-56" role="img" aria-label={`Activité par jour : ${total} interactions sur la période`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -18 }} barCategoryGap="30%">
              <CartesianGrid vertical={false} stroke="var(--color-grid)" />
              <XAxis dataKey="day" tickFormatter={(d: string) => dayFmt.format(new Date(d))} tick={{ fill: "var(--color-subtle)", fontSize: 11 }} axisLine={{ stroke: "var(--color-axis)" }} tickLine={false} minTickGap={24} />
              <YAxis allowDecimals={false} tick={{ fill: "var(--color-subtle)", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip content={<TooltipBox />} cursor={{ fill: "rgb(148 163 184 / 0.06)" }} />
              {SERIES.map((s, i) => (
                <Bar key={s.key} dataKey={s.key} stackId="a" fill={s.color} maxBarSize={24} stroke="var(--color-surface)" strokeWidth={i === 0 ? 0 : 2} radius={i === SERIES.length - 1 ? [4, 4, 0, 0] : 0} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
          {total === 0 && <p className="absolute inset-0 flex items-center justify-center text-[13px] text-subtle">Aucune interaction enregistrée sur la période.</p>}
        </div>
      )}
    </div>
  );
}
