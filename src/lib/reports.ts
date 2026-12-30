import { AppError, ERROR_CODES } from "@/lib/errors";
import { verifiedProfileCompletion, verifiedSkillLevelMap } from "@/lib/server-graduate";
import type { VerifiedSkillRecord } from "@/lib/verification-store";
import type { Graduate } from "@/types";

/**
 * CSV report writer with spreadsheet formula-injection protection (add-on).
 *
 * Gemini's loophole review flagged CSV injection in the existing client-side
 * `toCSV` helper (src/lib/calculations.ts), which only escaped quotes/commas
 * and passed cells beginning with =, +, -, @ (or tab/CR) straight through.
 * Server-generated reports are opened by university staff in Excel, so this
 * module neutralises formula-like cells by prefixing them with a single quote
 * BEFORE RFC 4180 quoting. Numbers produced by the server stay numeric.
 */

export type CsvPrimitive = string | number | boolean | null | undefined;
export type CsvRow = Record<string, CsvPrimitive>;

/** Matches cells that Excel / LibreOffice / Sheets may evaluate as a formula. */
const FORMULA_TRIGGER = /^[\s\u0000-\u001F]*[=+\-@\t\r]/;
/** A leading apostrophe is itself a formula-hiding vector if followed by a trigger. */
const LEADING_APOSTROPHE_TRIGGER = /^'[\s\u0000-\u001F]*[=+\-@]/;

export function escapeCsvField(value: CsvPrimitive): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  if (typeof value === "boolean") return value ? "true" : "false";

  // Normalise embedded NULs and CR/CRLF so every spreadsheet sees one record.
  let text = value.replace(/\u0000/g, "").replace(/\r\n?/g, "\n");

  if (FORMULA_TRIGGER.test(text) || LEADING_APOSTROPHE_TRIGGER.test(text)) {
    text = `'${text}`;
  }

  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toSafeCsv(rows: CsvRow[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(escapeCsvField).join(","),
    ...rows.map((row) => headers.map((header) => escapeCsvField(row[header])).join(",")),
  ];
  return lines.join("\r\n");
}

export interface UniversityReportRow extends CsvRow {
  GraduateID: string;
  Name: string;
  Programme: string;
  Faculty: string;
  CGPA: number;
  /** Profile completion %, where the "6+ skills" check counts only VERIFIED skills. */
  ProfileCompletion: number;
  VerifiedSkills: number;
  TechnicalSkills: string;
  EmploymentStatus: string;
}

export interface UniversityCsvReport {
  filename: string;
  csv: string;
  rowCount: number;
  graduatesIncluded: number;
  generatedAt: string;
}

export function sanitizeFilenamePart(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "university";
}

/**
 * Build the university employability report from server data only.
 * Skills columns are derived from attested verified_skills - self-reported
 * `claimed_skills` never appear in the export.
 */
export function buildUniversityCsvReport(args: {
  universityId: string;
  graduates: Graduate[];
  verifiedByGraduate: Map<string, VerifiedSkillRecord[]>;
  generatedAt: Date;
}): UniversityCsvReport {
  const { universityId, graduates, verifiedByGraduate, generatedAt } = args;

  const rows: UniversityReportRow[] = graduates.map((graduate) => {
    const verified = (verifiedByGraduate.get(graduate.id) ?? []).filter((record) => record.status === "attested");
    const levels = verifiedSkillLevelMap(verified);
    const technical = Object.entries(levels)
      .filter(([, level]) => level > 0)
      .map(([skillId, level]) => `${skillId}:${level}`)
      .sort()
      .join("; ");

    return {
      GraduateID: graduate.id,
      Name: graduate.name,
      Programme: graduate.programme,
      Faculty: graduate.faculty,
      CGPA: graduate.cgpa,
      ProfileCompletion: verifiedProfileCompletion(graduate, Object.keys(levels).length),
      VerifiedSkills: Object.keys(levels).length,
      TechnicalSkills: technical,
      EmploymentStatus: graduate.employmentStatus,
    };
  });

  rows.sort((a, b) => String(a.Name).localeCompare(String(b.Name)) || String(a.GraduateID).localeCompare(String(b.GraduateID)));

  if (rows.length === 0) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "No graduates are registered at this university yet.", 404);
  }

  const date = generatedAt.toISOString().slice(0, 10);
  return {
    filename: `graduate360-${sanitizeFilenamePart(universityId)}-${date}.csv`,
    csv: toSafeCsv(rows),
    rowCount: rows.length,
    graduatesIncluded: new Set(rows.map((row) => row.GraduateID)).size,
    generatedAt: generatedAt.toISOString(),
  };
}
