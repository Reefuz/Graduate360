import { describe, expect, it } from "vitest";
import { ALERTS, employerGapTrend, kpis, programmeRisk, records, riskTrend } from "@/lib/metrics";
import { toCSV } from "@/lib/csv";
import { EMPLOYER_FEEDBACK } from "@/data/cohort";
import { PROGRAMMES, YEARS } from "@/data/institution";

describe("demo scenario (SAMPLE DATA)", () => {
  it("Marketing shows high employment with low degree-job alignment in the latest cohort", () => {
    const k = kpis(records("mkt", 2025));
    expect(Math.round(k.employmentRate)).toBe(94);
    expect(Math.round(k.matchRate)).toBe(49);
  });

  it("Marketing employer-reported competency gaps rise every period", () => {
    const rates = employerGapTrend("mkt").map((p) => p.rate);
    for (let i = 1; i < rates.length; i++) expect(rates[i]).toBeGreaterThan(rates[i - 1]);
  });

  it("the highest-priority early warning is Marketing and carries a rationale", () => {
    expect(ALERTS[0].programmeId).toBe("mkt");
    expect(ALERTS[0].level).toBe("High");
    for (const a of ALERTS) expect(a.rationale.length).toBeGreaterThan(40);
  });

  it("employer feedback covers every programme and year with gap reports never above forms", () => {
    expect(EMPLOYER_FEEDBACK).toHaveLength(PROGRAMMES.length * YEARS.length);
    for (const f of EMPLOYER_FEEDBACK) expect(f.gapReports).toBeLessThanOrEqual(f.forms);
  });
});

describe("programme intelligence", () => {
  it("returns one row per programme, high risk first, and only flags the latest cohort", () => {
    const latest = programmeRisk(2025);
    expect(latest).toHaveLength(PROGRAMMES.length);
    expect(latest[0].risk).toBe("High");
    expect(programmeRisk(2023).every((r) => r.risk === "None")).toBe(true);
  });

  it("risk trend has one point per year with all three series", () => {
    const t = riskTrend("mkt");
    expect(t.map((p) => p.year)).toEqual(YEARS.map(String));
    expect(t[t.length - 1]["Degree-job alignment"]).toBe(49);
  });
});

describe("client CSV export", () => {
  it("neutralises spreadsheet formulas in text and leaves numbers alone", () => {
    const csv = toCSV([{ note: "=HYPERLINK(\"x\")", plus: "+1", n: -5 }]);
    const row = csv.split("\n")[1];
    expect(row.startsWith(`"'=HYPERLINK`)).toBe(true);
    expect(row).toContain("'+1");
    expect(row.endsWith(",-5")).toBe(true);
  });
});
