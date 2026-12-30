"use client";

import { Bar, BarChart, CartesianGrid, Legend as RLegend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip, C, axisProps, gridProps } from "@/components/charts/chart-kit";
import { byProgramme, records, riskTrend, salaryBands, satisfactionDist, trend } from "@/lib/metrics";

const legend = { wrapperStyle: { fontSize: 12, color: C.axis } };

/** Matched, mismatched and not employed graduates per programme. */
export function MatchByProgrammeChart({ year, height = "h-64" }: { year: number; height?: string }) {
  const data = byProgramme(year);
  return (
    <div className={height}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -16, right: 8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="name" {...axisProps} interval={0} fontSize={10} />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
          <RLegend {...legend} />
          <Bar dataKey="Matched" stackId="a" fill={C.positive} />
          <Bar dataKey="Mismatched" stackId="a" fill={C.caution} />
          <Bar dataKey="Not employed" stackId="a" fill={C.muted} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Employment quality over reporting periods: the gap between employment and match. */
export function QualityTrendChart({ programmeId, height = "h-64" }: { programmeId: string; height?: string }) {
  const data = trend(programmeId);
  return (
    <div className={height}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: -16, right: 12, top: 8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="year" {...axisProps} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip content={<ChartTooltip format={(v) => `${v}%`} />} />
          <RLegend {...legend} />
          <Line type="monotone" dataKey="Employment rate" stroke={C.neutral} strokeWidth={2} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="Degree job-match rate" stroke={C.brand} strokeWidth={2.5} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="Matched and RM3,000+" stroke={C.positive} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
          <Line type="monotone" dataKey="Feel ready for work" stroke={C.sand} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Risk explanation: employment holds while alignment falls and employer-reported gaps rise. */
export function RiskTrendChart({ programmeId, height = "h-64" }: { programmeId: string; height?: string }) {
  const data = riskTrend(programmeId);
  return (
    <div className={height}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: -16, right: 12, top: 8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="year" {...axisProps} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip content={<ChartTooltip format={(v) => `${v}%`} />} />
          <RLegend {...legend} />
          <Line type="monotone" dataKey="Employment rate" stroke={C.neutral} strokeWidth={2} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="Degree-job alignment" stroke={C.brand} strokeWidth={2.5} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="Employer-reported competency gap" stroke={C.danger} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SalaryBandChart({ programmeId, year }: { programmeId: string; year: number }) {
  const data = salaryBands(records(programmeId, year));
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -16, right: 8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="band" {...axisProps} interval={0} fontSize={10} />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
          <RLegend {...legend} />
          <Bar dataKey="Matched" fill={C.positive} radius={[4, 4, 0, 0]} />
          <Bar dataKey="Mismatched" fill={C.caution} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SatisfactionChart({ programmeId, year }: { programmeId: string; year: number }) {
  const data = satisfactionDist(records(programmeId, year));
  return (
    <div className="h-52">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -16, right: 8 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="score" {...axisProps} />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<ChartTooltip />} />
          <Bar dataKey="Graduates" fill={C.brand} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
