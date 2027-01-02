"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { chartDayWindow, type Round } from "@/modules/shared/entities/stay-chart";

const HOUR = 3_600_000;
const num = (text: string): number | null => (text.trim() !== "" && Number.isFinite(Number(text)) ? Number(text) : null);

interface Series {
  key: string;
  label: string;
  color: string;
}

/** One small chart over the chart day: lines over time, gaps joined, the shift starts marked. */
function Panel({ title, unit, data, series, domain, from, to }: { title: string; unit: string; data: Record<string, number | null>[]; series: Series[]; domain: [number | "auto", number | "auto"]; from: number; to: number }) {
  const clock = useDateTime();
  const config = Object.fromEntries(series.map((item) => [item.key, { label: item.label, color: item.color }])) as ChartConfig;
  // A tick every 6 hours is the three shifts' starts and the middle of the night (7 AM, 1 PM, 7 PM, 1 AM, 7 AM).
  const ticks = [0, 1, 2, 3, 4].map((step) => from + step * 6 * HOUR);
  const any = data.some((point) => series.some((item) => point[item.key] !== null && point[item.key] !== undefined));

  return (
    <section className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <h3 className="text-sm font-medium">
        {title} {unit ? <span className="font-normal text-muted-foreground">{unit}</span> : null}
      </h3>
      {any ? (
        <ChartContainer config={config} className="aspect-auto h-52 w-full">
          <LineChart data={data} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="t" type="number" scale="time" domain={[from, to]} ticks={ticks} tickFormatter={(value: number) => clock.custom(value, "h a")} tickLine={false} axisLine={false} />
            <YAxis domain={domain} width={36} tickLine={false} axisLine={false} />
            {[from + 6 * HOUR, from + 12 * HOUR].map((at) => (
              <ReferenceLine key={at} x={at} strokeDasharray="3 3" className="stroke-muted-foreground/40" />
            ))}
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, payload) => clock.dateTime(Number(payload?.[0]?.payload?.t))} />} />
            {series.map((item) => (
              <Line key={item.key} dataKey={item.key} type="monotone" stroke={`var(--color-${item.key})`} strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />
            ))}
          </LineChart>
        </ChartContainer>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">-</p>
      )}
    </section>
  );
}

/** The paper TPR chart as graphs: temperature, then pulse with breathing, then blood pressure, over the chart day (7 AM to 7 AM). */
export function StayTprChart({ rounds, day }: { rounds: Round[]; day: string }) {
  const t = useTranslations("stayChart");
  const tf = useTranslations("stayChart.fields");
  const window = useMemo(() => chartDayWindow(day), [day]);
  const from = Date.parse(window.from);
  const to = Date.parse(window.to);

  const data = useMemo(
    () =>
      [...rounds]
        .reverse()
        .map((round) => ({
          t: Date.parse(round.recordedAt),
          temperature: num(round.values.temperature),
          pulse: num(round.values.pulse),
          respiratoryRate: num(round.values.respiratoryRate),
          systolic: num(round.values.systolic),
          diastolic: num(round.values.diastolic),
        })),
    [rounds],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Panel title={tf("temperature")} unit="°F" data={data} series={[{ key: "temperature", label: tf("temperature"), color: "var(--chart-1)" }]} domain={[96, 104]} from={from} to={to} />
      <Panel
        title={t("pulseAndBreathing")}
        unit="/min"
        data={data}
        series={[
          { key: "pulse", label: tf("pulse"), color: "var(--chart-2)" },
          { key: "respiratoryRate", label: tf("respiratoryRate"), color: "var(--chart-4)" },
        ]}
        domain={[0, "auto"]}
        from={from}
        to={to}
      />
      <Panel
        title={tf("bloodPressure")}
        unit="mm Hg"
        data={data}
        series={[
          { key: "systolic", label: tf("systolic"), color: "var(--chart-3)" },
          { key: "diastolic", label: tf("diastolic"), color: "var(--chart-5)" },
        ]}
        domain={[40, "auto"]}
        from={from}
        to={to}
      />
    </div>
  );
}
