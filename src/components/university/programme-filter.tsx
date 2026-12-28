"use client";

import { Select } from "@/components/dashboard/kit";
import { PROGRAMMES, YEARS } from "@/data/institution";

export function ProgrammeFilter({
  programmeId,
  year,
  onProgramme,
  onYear,
  allowAll = false,
}: {
  programmeId: string;
  year?: number;
  onProgramme: (id: string) => void;
  onYear?: (y: number) => void;
  allowAll?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Select aria-label="Programme" value={programmeId} onChange={(e) => onProgramme(e.target.value)} className="w-full sm:w-60">
        {allowAll && <option value="all" className="bg-ink-800">All programmes</option>}
        {PROGRAMMES.map((p) => <option key={p.id} value={p.id} className="bg-ink-800">{p.name}</option>)}
      </Select>
      {year !== undefined && onYear && (
        <Select aria-label="Year" value={year} onChange={(e) => onYear(Number(e.target.value))} className="w-full sm:w-36">
          {YEARS.map((y) => <option key={y} value={y} className="bg-ink-800">Cohort {y}</option>)}
        </Select>
      )}
    </div>
  );
}
