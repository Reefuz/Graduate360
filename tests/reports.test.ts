import { describe, expect, it } from "vitest";
import { toCSV } from "@/lib/calculations";
import { isAppError } from "@/lib/errors";
import { escapeCsvField, sanitizeFilenamePart, toSafeCsv, buildUniversityCsvReport } from "@/lib/reports";
import { GRADUATE_A, makeGraduate, makeVerifiedRecord, UNIVERSITY_A, UNIVERSITY_B } from "./helpers/fixtures";

describe("escapeCsvField", () => {
  it("handles primitives and RFC 4180 quoting", () => {
    expect(escapeCsvField(null)).toBe("");
    expect(escapeCsvField(undefined)).toBe("");
    expect(escapeCsvField(42)).toBe("42");
    expect(escapeCsvField(3.5)).toBe("3.5");
    expect(escapeCsvField(Number.NaN)).toBe("");
    expect(escapeCsvField(Number.POSITIVE_INFINITY)).toBe("");
    expect(escapeCsvField(true)).toBe("true");
    expect(escapeCsvField(false)).toBe("false");
    expect(escapeCsvField("plain text")).toBe("plain text");
    expect(escapeCsvField("a,b")).toBe('"a,b"');
    expect(escapeCsvField('he said "hi"')).toBe('"he said ""hi"""');
    expect(escapeCsvField("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvField("line1\r\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvField("nul\u0000byte")).toBe("nulbyte");
  });

  it.each([
    ["=1+1", "'=1+1"],
    ["=HYPERLINK(\"http://evil.test\",\"click\")", "\"'=HYPERLINK(\"\"http://evil.test\"\",\"\"click\"\")\""],
    ["+SUM(A1:A2)", "'+SUM(A1:A2)"],
    ["-2+3+cmd|' /C calc'!A0", "'-2+3+cmd|' /C calc'!A0"],
    ["@SUM(1,2)", "\"'@SUM(1,2)\""],
    ["\t=1+1", "'\t=1+1"],
    ["\r=1+1", "\"'\n=1+1\""],
    [" =1+1", "' =1+1"],
    ["\n=1+1", "\"'\n=1+1\""],
    ["'=1+1", "''=1+1"],
    ["'=cmd|'!A0", "''=cmd|'!A0"],
  ])("neutralises formula-like string %j", (input, expected) => {
    expect(escapeCsvField(input)).toBe(expected);
  });

  it("keeps benign values untouched", () => {
    expect(escapeCsvField("Aisyah Rahman")).toBe("Aisyah Rahman");
    expect(escapeCsvField("1+1")).toBe("1+1");
    expect(escapeCsvField("a-b")).toBe("a-b");
    expect(escapeCsvField("user@example.edu")).toBe("user@example.edu");
    expect(escapeCsvField("'quoted")).toBe("'quoted");
    expect(escapeCsvField("+6 012-345 6789")).toBe("'+6 012-345 6789");
  });
});

describe("toSafeCsv", () => {
  it("returns an empty string for no rows", () => {
    expect(toSafeCsv([])).toBe("");
  });

  it("writes headers from the first row and joins records with CRLF", () => {
    const csv = toSafeCsv([
      { Name: "Aisyah, Rahman", Score: 88, Note: 'said "ok"' },
      { Name: "=1+1", Score: 0, Note: null },
    ]);
    expect(csv).toBe('Name,Score,Note\r\n"Aisyah, Rahman",88,"said ""ok"""\r\n\'=1+1,0,');
  });
});

describe("sanitizeFilenamePart", () => {
  it("keeps filenames inert", () => {
    expect(sanitizeFilenamePart("u-utsm")).toBe("u-utsm");
    expect(sanitizeFilenamePart("Universiti Teknologi Seri Mutiara")).toBe("Universiti-Teknologi-Seri-Mutiara");
    expect(sanitizeFilenamePart('../../etc/passwd"')).toBe("etc-passwd");
    expect(sanitizeFilenamePart("")).toBe("university");
    expect(sanitizeFilenamePart("x".repeat(120))).toHaveLength(60);
  });
});

describe("buildUniversityCsvReport", () => {
  const generatedAt = new Date("2026-03-01T10:00:00.000Z");

  it("uses only attested verified skills, never self-reported claims, and documents profile completion accordingly", () => {
    const aisyah = makeGraduate();
    const verified = new Map([
      [
        GRADUATE_A,
        [
          makeVerifiedRecord({ skillId: "sql", thirdParty: { level: 4 } }),
          makeVerifiedRecord({ skillId: "python", aiAudit: { level: 2, confidenceScore: 40 } }),
          // Pending third-party record must not count as verified.
          makeVerifiedRecord({ skillId: "excel", thirdParty: { level: 5 }, status: "pending" }),
        ],
      ],
    ]);

    const report = buildUniversityCsvReport({
      universityId: UNIVERSITY_A,
      graduates: [aisyah],
      verifiedByGraduate: verified,
      generatedAt,
    });

    expect(report.filename).toBe("graduate360-u-utsm-2026-03-01.csv");
    expect(report.rowCount).toBe(1);
    expect(report.graduatesIncluded).toBe(1);
    expect(report.generatedAt).toBe("2026-03-01T10:00:00.000Z");

    const [header, row] = report.csv.split("\r\n");
    expect(header).toBe("GraduateID,Name,Programme,Faculty,CGPA,ProfileCompletion,VerifiedSkills,TechnicalSkills,EmploymentStatus");
    // Profile completion: 9 of 10 checks pass ("6+ verified skills" fails with only 2).
    expect(row).toBe(
      "g-aisyah,Aisyah Rahman,BSc Business Analytics,Faculty of Computing,3.72,90,2,python:2; sql:4,seeking"
    );
    // Self-reported excel/communication/sql level 5 never appears.
    expect(report.csv).not.toContain("excel");
    expect(report.csv).not.toContain("communication");
  });

  it("neutralises spreadsheet formulas in names and programmes", () => {
    const malicious = makeGraduate({
      id: "g-malicious",
      name: '=HYPERLINK("http://evil.test","click")',
      programme: "+SUM(1,2)",
      faculty: "@cmd",
      email: "malicious@student.example.edu",
      avatar: undefined,
      bio: undefined,
      resumeName: undefined,
      experienceMonths: 0,
    });
    const report = buildUniversityCsvReport({
      universityId: UNIVERSITY_A,
      graduates: [malicious],
      verifiedByGraduate: new Map([[malicious.id, []]]),
      generatedAt,
    });
    const [, row] = report.csv.split("\r\n");
    expect(row).toContain(`"'=HYPERLINK(""http://evil.test"",""click"")"`);
    expect(row).toContain("'+SUM(1,2)");
    expect(row).toContain("'@cmd");
    expect(report.csv).not.toContain(",=HYPERLINK");
    expect(report.csv).not.toContain(",+SUM");
    expect(report.csv).not.toContain(",@cmd");
    // No verified skills => 5 of 10 profile checks, 0 verified skills.
    expect(row).toContain(",3.72,50,0,,");
  });

  it("sorts rows by name and fails with 404 when the university has no graduates", () => {
    const zara = makeGraduate({ id: "g-zara", name: "Zara Ismail" });
    const aisyah = makeGraduate({ id: "g-aisyah", name: "Aisyah Rahman" });
    const report = buildUniversityCsvReport({
      universityId: UNIVERSITY_A,
      graduates: [zara, aisyah],
      verifiedByGraduate: new Map(),
      generatedAt,
    });
    const names = report.csv.split("\r\n").slice(1).map((line) => line.split(",")[1]);
    expect(names).toEqual(["Aisyah Rahman", "Zara Ismail"]);

    try {
      buildUniversityCsvReport({ universityId: UNIVERSITY_B, graduates: [], verifiedByGraduate: new Map(), generatedAt });
      throw new Error("expected failure");
    } catch (error) {
      expect(isAppError(error)).toBe(true);
      if (isAppError(error)) {
        expect(error.code).toBe("NOT_FOUND");
        expect(error.status).toBe(404);
      }
    }
  });

  it("demonstrates the loophole in the original client-side toCSV helper that this add-on closes", () => {
    const rows = [{ Name: "=1+1", Programme: "+SUM(A1:A2)" }];
    const legacy = toCSV(rows);
    expect(legacy.split("\n")[1]).toBe("=1+1,+SUM(A1:A2)");

    const safe = toSafeCsv(rows);
    expect(safe.split("\r\n")[1]).toBe("'=1+1,'+SUM(A1:A2)");
  });
});
