import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { combineVerification } from "@/lib/scoring";

/**
 * These tests execute supabase/schema.sql in a real PostgreSQL engine (PGlite
 * = Postgres compiled to WASM) with a minimal Supabase auth stub. They cover
 * the generated dual-verification columns, the service-role RPCs, RLS read
 * scopes, column privileges and the marketplace constraints that unit tests
 * with in-memory fakes cannot prove.
 */

const SCHEMA_SQL = readFileSync(resolve(process.cwd(), "supabase", "schema.sql"), "utf8");

const UUID = {
  admin: "00000000-0000-0000-0000-000000000001",
  uniA: "00000000-0000-0000-0000-000000000002",
  uniB: "00000000-0000-0000-0000-000000000003",
  aisyah: "00000000-0000-0000-0000-000000000004",
  daniel: "00000000-0000-0000-0000-000000000005",
  employerApproved: "00000000-0000-0000-0000-000000000006",
  employerPending: "00000000-0000-0000-0000-000000000007",
  mei: "00000000-0000-0000-0000-000000000008",
  employerInactive: "00000000-0000-0000-0000-000000000009",
} as const;

const GRAD = { aisyah: "g-aisyah", daniel: "g-daniel", mei: "g-mei" } as const;

// Query rows are asserted field-by-field in the tests below.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
let db: PGlite;

async function asSuperuser() {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [""]);
}

async function actAs(userId: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId ?? ""]);
  await db.exec("set role authenticated");
}

async function actAsDbRole(role: "anon" | "service_role") {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [""]);
  await db.exec(`set role ${role}`);
}

async function ids(sql: string, params: unknown[] = []): Promise<string[]> {
  const result = await db.query<{ id: string }>(sql, params);
  return result.rows.map((row) => row.id);
}

async function expectDbError(promise: Promise<unknown>, code: string, messagePattern?: RegExp) {
  try {
    await promise;
  } catch (error) {
    const dbError = error as { code?: string; message?: string };
    expect(dbError.code, dbError.message).toBe(code);
    if (messagePattern) expect(dbError.message ?? "").toMatch(messagePattern);
    return;
  }
  throw new Error(`expected database error ${code}, but the statement succeeded`);
}

function parseJsonColumn(value: unknown): Row {
  return (typeof value === "string" ? JSON.parse(value) : value) as Row;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create schema if not exists auth;
    create table auth.users (id uuid primary key, email text);
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;

    create or replace function auth.uid()
    returns uuid
    language sql
    stable
    as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;

    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
  `);

  await db.exec(SCHEMA_SQL);

  await db.exec(`
    insert into auth.users (id, email) values
      ('${UUID.admin}', 'admin@graduate360.test'),
      ('${UUID.uniA}', 'admin@utsm.test'),
      ('${UUID.uniB}', 'admin@um.test'),
      ('${UUID.aisyah}', 'aisyah@student.example.edu'),
      ('${UUID.daniel}', 'daniel@student.example.edu'),
      ('${UUID.mei}', 'mei@student.example.edu'),
      ('${UUID.employerApproved}', 'hr@nusantara.test'),
      ('${UUID.employerPending}', 'hr@pending.test'),
      ('${UUID.employerInactive}', 'hr@inactive.test');

    insert into public.universities (id, name, short_name, location) values
      ('u-utsm', 'Universiti Teknologi Seri Mutiara', 'UTSM', 'Kuala Lumpur'),
      ('u-um', 'Universiti Malaya', 'UM', 'Kuala Lumpur');

    insert into public.employers (id, name, industry, location, status, active) values
      ('e-approved', 'Nusantara Digital Sdn Bhd', 'Technology', 'Kuala Lumpur', 'approved', true),
      ('e-pending', 'Pending Ventures', 'Technology', 'Penang', 'pending', true),
      ('e-inactive', 'Dormant Corp', 'Technology', 'Johor', 'approved', false);

    insert into public.graduates
      (id, name, email, university_id, faculty, programme, field_id, level, graduation_year, cgpa, location,
       claimed_skills, experience_months, interests, employment_status, active, discoverable, bio, avatar,
       resume_name, expected_salary)
    values
      ('g-aisyah', 'Aisyah Rahman', 'aisyah@student.example.edu', 'u-utsm', 'Faculty of Computing',
       'BSc Business Analytics', 'data', 'bachelor', 2025, 3.72, 'Kuala Lumpur',
       '{"sql": 5, "excel": 5}'::jsonb, 6, '{data,analytics}', 'seeking', true, true,
       'Analytics graduate', 'https://example.test/aisyah.png', 'aisyah-cv.pdf', 4800),
      ('g-daniel', 'Daniel Tan', 'daniel@student.example.edu', 'u-um', 'Faculty of Computer Science',
       'BSc Computer Science', 'computing', 'bachelor', 2025, 3.40, 'Petaling Jaya',
       '{"python": 5}'::jsonb, 3, '{software}', 'seeking', true, true, null, null, null, 4500),
      ('g-mei', 'Mei Ling', 'mei@student.example.edu', 'u-utsm', 'Faculty of Business',
       'BBA', 'business', 'bachelor', 2025, 3.50, 'Kuala Lumpur',
       '{"excel": 5}'::jsonb, 0, '{finance}', 'seeking', true, false, null, null, null, 4000);

    insert into public.profiles (id, role, graduate_id, university_id, employer_id, verified_email) values
      ('${UUID.admin}', 'admin', null, null, null, 'admin@graduate360.test'),
      ('${UUID.uniA}', 'university', null, 'u-utsm', null, 'admin@utsm.test'),
      ('${UUID.uniB}', 'university', null, 'u-um', null, 'admin@um.test'),
      ('${UUID.aisyah}', 'graduate', 'g-aisyah', null, null, 'aisyah@student.example.edu'),
      ('${UUID.daniel}', 'graduate', 'g-daniel', null, null, 'daniel@student.example.edu'),
      ('${UUID.mei}', 'graduate', 'g-mei', null, null, 'mei@student.example.edu'),
      ('${UUID.employerApproved}', 'employer', null, null, 'e-approved', 'hr@nusantara.test'),
      ('${UUID.employerPending}', 'employer', null, null, 'e-pending', 'hr@pending.test'),
      ('${UUID.employerInactive}', 'employer', null, null, 'e-inactive', 'hr@inactive.test');

    insert into public.jobs
      (id, employer_id, title, industry, category_id, location, employment_type, salary_min, salary_max, min_education, status, moderation)
    values
      ('j-live', 'e-approved', 'Junior Data Analyst', 'Technology', 'data', 'Kuala Lumpur', 'Full-time', 3800, 5200, 'bachelor', 'published', 'approved'),
      ('j-live-2', 'e-approved', 'Data Engineer', 'Technology', 'data', 'Kuala Lumpur', 'Full-time', 4500, 6500, 'bachelor', 'published', 'approved'),
      ('j-pending', 'e-approved', 'Unmoderated Analyst', 'Technology', 'data', 'Kuala Lumpur', 'Full-time', 3000, 4000, 'bachelor', 'published', 'pending'),
      ('j-draft', 'e-approved', 'Draft Role', 'Technology', 'data', 'Kuala Lumpur', 'Full-time', 3000, 4000, 'bachelor', 'draft', 'approved'),
      ('j-pending-employer', 'e-pending', 'Pending Employer Role', 'Technology', 'data', 'Penang', 'Full-time', 3000, 4000, 'bachelor', 'published', 'approved'),
      ('j-inactive-employer', 'e-inactive', 'Inactive Employer Role', 'Technology', 'data', 'Johor', 'Full-time', 3000, 4000, 'bachelor', 'published', 'approved');

    insert into public.programmes (id, title, provider, provider_type, provider_id, visible) values
      ('p-visible', 'SQL Fundamentals', 'Graduate360', 'platform', null, true),
      ('p-visible-2', 'Python for Data', 'Graduate360', 'platform', null, true),
      ('p-hidden', 'Hidden Course', 'Graduate360', 'platform', null, false),
      ('p-uni-a', 'UTSM Analytics Bootcamp', 'UTSM', 'university', 'u-utsm', false),
      ('p-uni-b', 'UM Computing Bootcamp', 'UM', 'university', 'u-um', false),
      ('p-emp', 'Nusantara Graduate Academy', 'Nusantara Digital', 'employer', 'e-approved', false);

    insert into public.applications (id, job_id, graduate_id) values
      ('app-1', 'j-live', 'g-aisyah'),
      ('app-2', 'j-live', 'g-daniel'),
      ('app-3', 'j-live-2', 'g-daniel');

    insert into public.enrolments (id, programme_id, graduate_id) values
      ('en-1', 'p-visible', 'g-aisyah'),
      ('en-2', 'p-visible', 'g-daniel'),
      ('en-3', 'p-uni-a', 'g-aisyah'),
      ('en-4', 'p-uni-b', 'g-daniel'),
      ('en-5', 'p-emp', 'g-daniel'),
      ('en-6', 'p-visible', 'g-mei');

    insert into public.career_milestones (id, graduate_id, title, category) values
      ('m-1', 'g-aisyah', 'Update CV', 'Career'),
      ('m-2', 'g-daniel', 'Build portfolio', 'Skills'),
      ('m-3', 'g-mei', 'Save RM1000', 'Financial');
  `);
});

afterAll(async () => {
  await db?.close();
});

/* -------------------------------------------------------------------------- */

describe("schema install and privileges", () => {
  it("creates all 12 tables and enables RLS on every one", async () => {
    const result = await db.query<{ tablename: string; rowsecurity: boolean }>(
      `select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename`
    );
    const tables = result.rows.map((row) => row.tablename);
    expect(tables).toEqual([
      "applications",
      "audit_runs",
      "career_milestones",
      "employers",
      "enrolments",
      "graduates",
      "jobs",
      "profiles",
      "programmes",
      "third_party_events",
      "universities",
      "verified_skills",
    ]);
    expect(result.rows.every((row) => row.rowsecurity)).toBe(true);
  });

  it("grants authenticated only the verbs it needs and restricts RPCs to service_role", async () => {
    const tablePrivileges = await db.query<Row>(`
      select
        has_table_privilege('authenticated', 'public.graduates', 'SELECT') as auth_grad_select,
        has_table_privilege('authenticated', 'public.graduates', 'UPDATE') as auth_grad_update,
        has_table_privilege('authenticated', 'public.graduates', 'INSERT') as auth_grad_insert,
        has_table_privilege('authenticated', 'public.verified_skills', 'SELECT') as auth_vs_select,
        has_table_privilege('authenticated', 'public.verified_skills', 'INSERT') as auth_vs_insert,
        has_table_privilege('authenticated', 'public.audit_runs', 'UPDATE') as auth_audit_update,
        has_table_privilege('authenticated', 'public.jobs', 'INSERT') as auth_jobs_insert,
        has_table_privilege('authenticated', 'public.applications', 'DELETE') as auth_app_delete,
        has_table_privilege('anon', 'public.graduates', 'SELECT') as anon_grad_select,
        has_table_privilege('service_role', 'public.verified_skills', 'INSERT') as service_vs_insert,
        has_table_privilege('service_role', 'public.audit_runs', 'DELETE') as service_audit_delete
    `);
    expect(tablePrivileges.rows[0]).toMatchObject({
      auth_grad_select: true,
      auth_grad_update: false,
      auth_grad_insert: false,
      auth_vs_select: true,
      auth_vs_insert: false,
      auth_audit_update: false,
      auth_jobs_insert: true,
      auth_app_delete: false,
      anon_grad_select: false,
      service_vs_insert: true,
      service_audit_delete: true,
    });

    const columnPrivileges = await db.query<Row>(`
      select
        has_column_privilege('authenticated', 'public.graduates', 'bio', 'UPDATE') as grad_bio_update,
        has_column_privilege('authenticated', 'public.graduates', 'claimed_skills', 'UPDATE') as grad_claimed_update,
        has_column_privilege('authenticated', 'public.graduates', 'university_id', 'UPDATE') as grad_uni_update,
        has_column_privilege('authenticated', 'public.jobs', 'moderation', 'UPDATE') as job_moderation_update,
        has_column_privilege('authenticated', 'public.jobs', 'employer_id', 'UPDATE') as job_owner_update,
        has_column_privilege('authenticated', 'public.applications', 'status', 'UPDATE') as app_status_update,
        has_column_privilege('authenticated', 'public.applications', 'graduate_id', 'UPDATE') as app_owner_update,
        has_column_privilege('authenticated', 'public.enrolments', 'progress', 'UPDATE') as enrolment_progress_update,
        has_column_privilege('authenticated', 'public.enrolments', 'graduate_id', 'UPDATE') as enrolment_owner_update,
        has_column_privilege('authenticated', 'public.verified_skills', 'verified_level', 'INSERT') as verified_level_insert
    `);
    expect(columnPrivileges.rows[0]).toMatchObject({
      grad_bio_update: true,
      grad_claimed_update: true,
      grad_uni_update: false,
      job_moderation_update: true, // column grant exists; RLS policy still forces pending on employer edits
      job_owner_update: false,
      app_status_update: true,
      app_owner_update: false,
      enrolment_progress_update: true,
      enrolment_owner_update: false,
      verified_level_insert: false,
    });

    const functions = await db.query<Row>(`
      select
        has_function_privilege('authenticated', 'public.record_ai_verification(text,text,integer,integer,text,text,timestamptz)', 'EXECUTE') as auth_ai,
        has_function_privilege('authenticated', 'public.record_third_party_verification(text,text,text,text,integer,text,timestamptz,jsonb)', 'EXECUTE') as auth_tp,
        has_function_privilege('service_role', 'public.record_ai_verification(text,text,integer,integer,text,text,timestamptz)', 'EXECUTE') as service_ai,
        has_function_privilege('service_role', 'public.record_third_party_verification(text,text,text,text,integer,text,timestamptz,jsonb)', 'EXECUTE') as service_tp,
        has_function_privilege('anon', 'public.current_app_role()', 'EXECUTE') as anon_role,
        has_function_privilege('authenticated', 'public.current_app_role()', 'EXECUTE') as auth_role
    `);
    expect(functions.rows[0]).toEqual({
      auth_ai: false,
      auth_tp: false,
      service_ai: true,
      service_tp: true,
      anon_role: false,
      auth_role: true,
    });
  });
});

/* -------------------------------------------------------------------------- */

describe("verified_skills generated columns (mirrored dual-verification rule)", () => {
  it("matches combineVerification for every pathway combination", async () => {
    await asSuperuser();
    const cases = [
      { key: "neither", tp: null, ai: null },
      { key: "tp-3", tp: { level: 3 }, ai: null },
      { key: "tp-5", tp: { level: 5 }, ai: null },
      { key: "ai-4-80", tp: null, ai: { level: 4, confidenceScore: 80 } },
      { key: "dual-3-4-60", tp: { level: 3 }, ai: { level: 4, confidenceScore: 60 } },
      { key: "dual-2-1-55", tp: { level: 2 }, ai: { level: 1, confidenceScore: 55 } }, // .5 rounding boundary
      { key: "dual-4-3-54", tp: { level: 4 }, ai: { level: 3, confidenceScore: 54 } },
      { key: "dual-5-5-100", tp: { level: 5 }, ai: { level: 5, confidenceScore: 100 } }, // cap at 100
      { key: "dual-0-0-0", tp: { level: 0 }, ai: { level: 0, confidenceScore: 0 } },
      { key: "dual-1-5-0", tp: { level: 1 }, ai: { level: 5, confidenceScore: 0 } },
    ] as const;

    for (const item of cases) {
      await db.query(
        `insert into public.verified_skills
          (graduate_id, skill_id, third_party_level, third_party_issuer, third_party_verified_at,
           ai_audit_level, ai_confidence_score, ai_model_used, ai_artifact_hash, ai_audited_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          GRAD.aisyah,
          `gen-${item.key}`,
          item.tp?.level ?? null,
          item.tp ? "talent-bank" : null,
          item.tp ? "2026-02-20T00:00:00.000Z" : null,
          item.ai?.level ?? null,
          item.ai?.confidenceScore ?? null,
          item.ai ? "glm-5.3" : null,
          item.ai ? `hash-${item.key}` : null,
          item.ai ? "2026-02-21T00:00:00.000Z" : null,
        ]
      );
    }

    const rows = await db.query<Row>(
      `select skill_id, verified_level, confidence_score, source_type
       from public.verified_skills
       where graduate_id = $1 and skill_id like 'gen-%'`,
      [GRAD.aisyah]
    );
    const bySkill = new Map(rows.rows.map((row) => [row.skill_id, row]));

    for (const item of cases) {
      const expected = combineVerification({
        thirdParty: item.tp,
        aiAudit: item.ai,
      });
      const row = bySkill.get(`gen-${item.key}`);
      expect(row, item.key).toBeDefined();
      expect(
        {
          verified_level: Number(row!.verified_level),
          confidence_score: Number(row!.confidence_score),
          source_type: row!.source_type,
        },
        item.key
      ).toEqual({
        verified_level: expected.verifiedLevel,
        confidence_score: expected.confidenceScore,
        source_type: expected.sourceType,
      });
    }
  });

  it("refuses direct writes to generated columns and partial/invalid pathway rows", async () => {
    await asSuperuser();
    await expectDbError(
      db.query(
        `insert into public.verified_skills (graduate_id, skill_id, third_party_level, third_party_issuer, third_party_verified_at, verified_level)
         values ($1, 'gen-direct', 3, 'talent-bank', now(), 5)`,
        [GRAD.aisyah]
      ),
      "428C9"
    );

    // Third-party level without issuer/verified_at.
    await expectDbError(
      db.query(`insert into public.verified_skills (graduate_id, skill_id, third_party_level) values ($1, 'bad-tp', 3)`, [
        GRAD.aisyah,
      ]),
      "23514"
    );
    // AI level without the rest of the AI evidence.
    await expectDbError(
      db.query(`insert into public.verified_skills (graduate_id, skill_id, ai_audit_level) values ($1, 'bad-ai', 3)`, [
        GRAD.aisyah,
      ]),
      "23514"
    );
    await expectDbError(
      db.query(
        `insert into public.verified_skills
          (graduate_id, skill_id, ai_audit_level, ai_confidence_score, ai_model_used, ai_artifact_hash, ai_audited_at)
         values ($1, 'bad-conf', 3, 101, 'glm-5.3', 'hash', now())`,
        [GRAD.aisyah]
      ),
      "23514"
    );
    await expectDbError(
      db.query(
        `insert into public.verified_skills (graduate_id, skill_id, third_party_level, third_party_issuer, third_party_verified_at)
         values ($1, 'bad-level', 6, 'talent-bank', now())`,
        [GRAD.aisyah]
      ),
      "23514"
    );
  });
});

/* -------------------------------------------------------------------------- */

describe("pathway RPCs (service_role only, dual-pathway preservation)", () => {
  it("denies RPC execution and direct verification writes to authenticated users, including admins", async () => {
    for (const user of [UUID.aisyah, UUID.admin]) {
      await actAs(user);
      await expectDbError(
        db.query(`select * from public.record_ai_verification($1, 'rpc-denied', 3, 60, $2, 'glm-5.3')`, [
          GRAD.aisyah,
          "a".repeat(64),
        ]),
        "42501"
      );
      await expectDbError(
        db.query(
          `select public.record_third_party_verification('talent-bank', 'evt-denied', $1, 'rpc-denied', 4, null, now(), '{}'::jsonb)`,
          [GRAD.aisyah]
        ),
        "42501"
      );
      await expectDbError(
        db.query(
          `insert into public.verified_skills (graduate_id, skill_id, third_party_level, third_party_issuer, third_party_verified_at)
           values ($1, 'direct-denied', 5, 'talent-bank', now())`,
          [GRAD.aisyah]
        ),
        "42501"
      );
      await expectDbError(
        db.query(`update public.verified_skills set status = 'invalidated' where graduate_id = $1`, [GRAD.aisyah]),
        "42501"
      );
      await expectDbError(db.query(`delete from public.verified_skills where graduate_id = $1`, [GRAD.aisyah]), "42501");
      await expectDbError(
        db.query(`insert into public.audit_runs (graduate_id, skill_id, artifact_url, artifact_hash, rubric_json, llm_output_json, model_used) values ($1, 'sql', 'https://github.com/a/b', 'hash-denied', '{}', '{}', 'glm-5.3')`, [
          GRAD.aisyah,
        ]),
        "42501"
      );
      await expectDbError(
        db.query(`insert into public.third_party_events (issuer, event_id, graduate_id, skill_id, level, issued_at, payload) values ('x', 'y', $1, 'sql', 4, now(), '{}')`, [
          GRAD.aisyah,
        ]),
        "42501"
      );
    }
  });

  it("preserves each pathway, resolves replays to the original event, and validates arguments", async () => {
    await asSuperuser();
    const hash = "b".repeat(64);
    await actAsDbRole("service_role");

    // 1. Third-party endorsement first.
    const tp1 = await db.query<{ result: unknown }>(
      `select public.record_third_party_verification('talent-bank', 'evt-1', $1, 'sql', 4, 'TB-2026-001', $2, $3::jsonb) as result`,
      [GRAD.aisyah, "2026-02-20T00:00:00.000Z", JSON.stringify({ source: "webhook", level: 4 })]
    );
    const first = parseJsonColumn(tp1.rows[0].result);
    expect(first.duplicate).toBe(false);
    expect(first.verification).toMatchObject({
      graduate_id: GRAD.aisyah,
      skill_id: "sql",
      third_party_level: 4,
      third_party_issuer: "talent-bank",
      third_party_reference: "TB-2026-001",
      ai_audit_level: null,
      ai_confidence_score: null,
      verified_level: 4,
      confidence_score: 80,
      source_type: "third_party",
      status: "attested",
    });

    // 2. Replaying (issuer, eventId) with a different subject must return the ORIGINAL
    //    event's verification and must not touch the new subject.
    const replay = await db.query<{ result: unknown }>(
      `select public.record_third_party_verification('talent-bank', 'evt-1', $1, 'python', 1, 'HIJACK', $2, '{}'::jsonb) as result`,
      [GRAD.daniel, "2026-02-25T00:00:00.000Z"]
    );
    const duplicate = parseJsonColumn(replay.rows[0].result);
    expect(duplicate.duplicate).toBe(true);
    expect(duplicate.verification).toMatchObject({
      graduate_id: GRAD.aisyah,
      skill_id: "sql",
      third_party_level: 4,
      third_party_issuer: "talent-bank",
      third_party_reference: "TB-2026-001",
    });
    const hijacked = await db.query(`select 1 from public.verified_skills where graduate_id = $1 and skill_id = 'python'`, [
      GRAD.daniel,
    ]);
    expect(hijacked.rows).toHaveLength(0);

    // 3. AI audit merges with the third-party pathway (dual verification).
    const ai1 = await db.query<Row>(
      `select * from public.record_ai_verification($1, 'sql', 2, 40, $2, 'glm-5.3', $3)`,
      [GRAD.aisyah, hash, "2026-02-22T00:00:00.000Z"]
    );
    expect(ai1.rows[0]).toMatchObject({
      third_party_level: 4,
      third_party_issuer: "talent-bank",
      third_party_reference: "TB-2026-001",
      ai_audit_level: 2,
      ai_confidence_score: 40,
      ai_model_used: "glm-5.3",
      ai_artifact_hash: hash,
      verified_level: 4,
      confidence_score: 70, // (4*20 + 40) / 2 + 10
      source_type: "dual_verified",
    });

    // 4. A newer third-party event updates only the third-party columns.
    const tp2 = await db.query<{ result: unknown }>(
      `select public.record_third_party_verification('talent-bank', 'evt-2', $1, 'sql', 5, 'TB-2026-002', $2, '{}'::jsonb) as result`,
      [GRAD.aisyah, "2026-02-26T00:00:00.000Z"]
    );
    expect(parseJsonColumn(tp2.rows[0].result)).toMatchObject({
      duplicate: false,
      verification: {
        third_party_level: 5,
        third_party_reference: "TB-2026-002",
        ai_audit_level: 2,
        ai_confidence_score: 40,
        verified_level: 5,
        confidence_score: 80, // (5*20 + 40) / 2 + 10
        source_type: "dual_verified",
      },
    });

    // 5. A newer AI audit updates only the AI columns.
    const ai2 = await db.query<Row>(
      `select * from public.record_ai_verification($1, 'sql', 1, 20, $2, 'nvidia/nemotron-3-ultra-550b-a55b', $3)`,
      [GRAD.aisyah, "c".repeat(64), "2026-02-27T00:00:00.000Z"]
    );
    expect(ai2.rows[0]).toMatchObject({
      third_party_level: 5,
      third_party_issuer: "talent-bank",
      third_party_reference: "TB-2026-002",
      ai_audit_level: 1,
      ai_confidence_score: 20,
      ai_model_used: "nvidia/nemotron-3-ultra-550b-a55b",
      verified_level: 5,
      confidence_score: 70, // (5*20 + 20) / 2 + 10
      source_type: "dual_verified",
    });

    // Original event payload and timestamp were never overwritten by the replay.
    const events = await db.query<Row>(
      `select event_id, graduate_id, skill_id, level, external_ref, issued_at, payload
       from public.third_party_events where issuer = 'talent-bank' order by event_id`
    );
    expect(events.rows).toHaveLength(2);
    expect(events.rows[0]).toMatchObject({
      event_id: "evt-1",
      graduate_id: GRAD.aisyah,
      skill_id: "sql",
      level: 4,
      external_ref: "TB-2026-001",
    });
    expect(parseJsonColumn(events.rows[0].payload)).toEqual({ source: "webhook", level: 4 });
    expect(events.rows[1]).toMatchObject({ event_id: "evt-2", level: 5, external_ref: "TB-2026-002" });

    // 6. Argument validation.
    await expectDbError(
      db.query(`select * from public.record_ai_verification($1, 'sql', 6, 60, $2, 'glm-5.3')`, [GRAD.aisyah, hash]),
      "22023",
      /invalid_level/
    );
    await expectDbError(
      db.query(`select * from public.record_ai_verification($1, 'sql', 3, 101, $2, 'glm-5.3')`, [GRAD.aisyah, hash]),
      "22023",
      /invalid_confidence/
    );
    await expectDbError(
      db.query(`select * from public.record_ai_verification($1, 'sql', 3, 60, 'short', 'glm-5.3')`, [GRAD.aisyah]),
      "22023",
      /invalid_artifact_hash/
    );
    await expectDbError(
      db.query(
        `select public.record_third_party_verification('talent-bank', 'evt-bad', $1, 'sql', 0, null, now(), '{}'::jsonb)`,
        [GRAD.aisyah]
      ),
      "22023",
      /invalid_level/
    );

    // 7. The two RPCs never create the combined columns directly; DB derives them.
    const persisted = await db.query<Row>(
      `select verified_level, confidence_score, source_type from public.verified_skills where graduate_id = $1 and skill_id = 'sql'`,
      [GRAD.aisyah]
    );
    expect(persisted.rows[0]).toEqual({ verified_level: 5, confidence_score: 70, source_type: "dual_verified" });
  });
});

/* -------------------------------------------------------------------------- */

describe("RLS: graduates, profiles and directory tables", () => {
  it("scopes graduate reads by role and treats employers as discoverable-only", async () => {
    await actAs(UUID.aisyah);
    expect(await ids(`select id from public.graduates order by id`)).toEqual([GRAD.aisyah]);

    await actAs(UUID.daniel);
    expect(await ids(`select id from public.graduates order by id`)).toEqual([GRAD.daniel]);

    await actAs(UUID.uniA);
    expect(await ids(`select id from public.graduates order by id`)).toEqual([GRAD.aisyah, GRAD.mei]);

    await actAs(UUID.uniB);
    expect(await ids(`select id from public.graduates order by id`)).toEqual([GRAD.daniel]);

    await actAs(UUID.employerApproved);
    expect(await ids(`select id from public.graduates order by id`)).toEqual([GRAD.aisyah, GRAD.daniel]);

    await actAs(UUID.admin);
    expect(await ids(`select id from public.graduates order by id`)).toEqual([GRAD.aisyah, GRAD.daniel, GRAD.mei]);

    await actAs(null);
    expect(await ids(`select id from public.graduates`)).toEqual([]);
  });

  it("lets graduates edit only their own self-reported columns", async () => {
    await actAs(UUID.aisyah);
    await db.query(`update public.graduates set bio = $1, claimed_skills = '{"sql": 3}'::jsonb where id = $2`, [
      "Updated bio",
      GRAD.aisyah,
    ]);
    await asSuperuser();
    const updated = await db.query<Row>(`select bio, claimed_skills, cgpa from public.graduates where id = $1`, [GRAD.aisyah]);
    expect(updated.rows[0].bio).toBe("Updated bio");
    expect(parseJsonColumn(updated.rows[0].claimed_skills)).toEqual({ sql: 3 });

    await actAs(UUID.aisyah);
    // Other graduates are not visible/updatable.
    const other = await db.query(`update public.graduates set bio = 'hacked' where id = $1`, [GRAD.daniel]);
    expect(other.affectedRows ?? 0).toBe(0);
    // Identity, institutional and active flags are outside the update grant.
    await expectDbError(
      db.query(`update public.graduates set university_id = 'u-um' where id = $1`, [GRAD.aisyah]),
      "42501"
    );
    await expectDbError(db.query(`update public.graduates set email = 'x@evil.test' where id = $1`, [GRAD.aisyah]), "42501");
    await expectDbError(db.query(`update public.graduates set active = false where id = $1`, [GRAD.aisyah]), "42501");
    await expectDbError(db.query(`delete from public.graduates where id = $1`, [GRAD.aisyah]), "42501");

    // Universities cannot edit graduate profiles: RLS filters every row out
    // (the UPDATE statement succeeds but affects zero rows).
    await actAs(UUID.uniA);
    const uniUpdate = await db.query(`update public.graduates set bio = 'uni edit' where id = $1`, [GRAD.aisyah]);
    expect(uniUpdate.affectedRows ?? 0).toBe(0);

    // Restore for later assertions.
    await asSuperuser();
    await db.query(`update public.graduates set bio = 'Analytics graduate', claimed_skills = '{"sql": 5, "excel": 5}'::jsonb where id = $1`, [
      GRAD.aisyah,
    ]);
  });

  it("shows profiles only to their owner or an admin and directory visibility as designed", async () => {
    await actAs(UUID.aisyah);
    expect(await ids(`select id::text as id from public.profiles order by id`)).toEqual([UUID.aisyah]);
    expect(await ids(`select id from public.universities order by id`)).toEqual(["u-um", "u-utsm"]);
    expect(await ids(`select id from public.employers order by id`)).toEqual(["e-approved", "e-inactive"]);

    await actAs(UUID.employerPending);
    expect(await ids(`select id from public.employers order by id`)).toEqual(["e-approved", "e-inactive", "e-pending"]);

    await actAs(UUID.admin);
    expect(await ids(`select id from public.employers order by id`)).toEqual(["e-approved", "e-inactive", "e-pending"]);
    expect(await ids(`select id::text as id from public.profiles order by id`)).toHaveLength(9);

    await actAs(UUID.uniA);
    expect(await ids(`select id::text as id from public.profiles order by id`)).toEqual([UUID.uniA]);

    // Clients can never write profiles (no grant).
    await asSuperuser();
    await actAs(UUID.aisyah);
    await expectDbError(
      db.query(`update public.profiles set role = 'admin' where id = $1`, [UUID.aisyah]),
      "42501"
    );
    await expectDbError(
      db.query(
        `insert into public.profiles (id, role, verified_email) values ($1, 'admin', 'x@evil.test')`,
        [UUID.aisyah]
      ),
      "42501"
    );
  });
});

/* -------------------------------------------------------------------------- */

describe("RLS: moderated job marketplace", () => {
  it("shows only live jobs to graduates and includes own listings for employers and admins", async () => {
    await actAs(UUID.aisyah);
    expect(await ids(`select id from public.jobs order by id`)).toEqual(["j-live", "j-live-2"]);

    await actAs(UUID.daniel);
    expect(await ids(`select id from public.jobs order by id`)).toEqual(["j-live", "j-live-2"]);

    await actAs(UUID.uniA);
    expect(await ids(`select id from public.jobs order by id`)).toEqual(["j-live", "j-live-2"]);

    await actAs(UUID.employerApproved);
    expect(await ids(`select id from public.jobs order by id`)).toEqual(["j-draft", "j-live", "j-live-2", "j-pending"]);

    await actAs(UUID.employerPending);
    expect(await ids(`select id from public.jobs order by id`)).toEqual(["j-live", "j-live-2", "j-pending-employer"]);

    await actAs(UUID.employerInactive);
    // An inactive employer account can still browse the live marketplace; it
    // also sees its own (otherwise hidden) listing.
    expect(await ids(`select id from public.jobs order by id`)).toEqual([
      "j-inactive-employer",
      "j-live",
      "j-live-2",
    ]);

    await actAs(UUID.admin);
    expect(await ids(`select id from public.jobs order by id`)).toEqual([
      "j-draft",
      "j-inactive-employer",
      "j-live",
      "j-live-2",
      "j-pending",
      "j-pending-employer",
    ]);
  });

  it("forces employer submissions and edits through moderation and stops self-approval", async () => {
    await actAs(UUID.employerApproved);
    await db.query(
      `insert into public.jobs
        (id, employer_id, title, industry, category_id, location, employment_type, salary_min, salary_max, min_education, status, moderation)
       values ('j-new', 'e-approved', 'New Role', 'Technology', 'data', 'Kuala Lumpur', 'Full-time', 3500, 4500, 'bachelor', 'published', 'pending')`
    );
    await asSuperuser();
    expect(
      await ids(`select id from public.jobs where id = 'j-new'`)
    ).toEqual(["j-new"]);

    await actAs(UUID.employerApproved);
    // Cannot self-approve on insert.
    await expectDbError(
      db.query(
        `insert into public.jobs
          (id, employer_id, title, industry, category_id, location, employment_type, salary_min, salary_max, min_education, moderation)
         values ('j-new-approved', 'e-approved', 'Sneaky', 'Technology', 'data', 'Kuala Lumpur', 'Full-time', 3500, 4500, 'bachelor', 'approved')`
      ),
      "42501"
    );
    // Cannot post as another employer.
    await expectDbError(
      db.query(
        `insert into public.jobs
          (id, employer_id, title, industry, category_id, location, employment_type, salary_min, salary_max, min_education, moderation)
         values ('j-other', 'e-pending', 'Sneaky', 'Technology', 'data', 'Kuala Lumpur', 'Full-time', 3500, 4500, 'bachelor', 'pending')`
      ),
      "42501"
    );
    // Editing an approved listing must reset moderation to pending; changing text
    // while leaving moderation='approved' is rejected.
    await expectDbError(db.query(`update public.jobs set title = 'Silent edit' where id = 'j-live'`), "42501");
    await expectDbError(db.query(`update public.jobs set moderation = 'approved' where id = 'j-pending'`), "42501");
    await db.query(`update public.jobs set title = 'Edited Analyst', moderation = 'pending' where id = 'j-live'`);
    await asSuperuser();
    const edited = await db.query<Row>(`select title, moderation from public.jobs where id = 'j-live'`);
    expect(edited.rows[0]).toEqual({ title: "Edited Analyst", moderation: "pending" });

    // Restore the live job before continuing.
    await db.query(`update public.jobs set title = 'Junior Data Analyst', moderation = 'approved' where id = 'j-live'`);

    await actAs(UUID.employerApproved);
    // Ownership columns are outside the column grant.
    await expectDbError(db.query(`update public.jobs set employer_id = 'e-pending' where id = 'j-live'`), "42501");
    // Another employer's listing is not updatable.
    const otherUpdate = await db.query(`update public.jobs set title = 'Hijacked' where id = 'j-pending-employer'`);
    expect(otherUpdate.affectedRows ?? 0).toBe(0);
    // Only own drafts can be deleted.
    await db.query(`delete from public.jobs where id = 'j-new'`); // status published -> not a draft
    await asSuperuser();
    expect(await ids(`select id from public.jobs where id = 'j-new'`)).toEqual(["j-new"]);
    await db.query(`update public.jobs set status = 'draft' where id = 'j-new'`);
    await actAs(UUID.employerApproved);
    await db.query(`delete from public.jobs where id = 'j-new'`);
    await asSuperuser();
    expect(await ids(`select id from public.jobs where id = 'j-new'`)).toEqual([]);

    // Graduates cannot insert or update jobs.
    await actAs(UUID.aisyah);
    await expectDbError(
      db.query(
        `insert into public.jobs
          (id, employer_id, title, industry, category_id, location, employment_type, salary_min, salary_max, min_education, moderation)
         values ('j-by-grad', 'e-approved', 'Fake', 'Technology', 'data', 'Kuala Lumpur', 'Full-time', 3500, 4500, 'bachelor', 'pending')`
      ),
      "42501"
    );
    const gradUpdate = await db.query(`update public.jobs set title = 'grad edit' where id = 'j-live'`);
    expect(gradUpdate.affectedRows ?? 0).toBe(0);

    // Admins can moderate any job.
    await actAs(UUID.admin);
    await db.query(`update public.jobs set moderation = 'approved' where id = 'j-pending'`);
    await asSuperuser();
    expect((await db.query<Row>(`select moderation from public.jobs where id = 'j-pending'`)).rows[0].moderation).toBe("approved");
    await db.query(`update public.jobs set moderation = 'pending' where id = 'j-pending'`);
  });
});

/* -------------------------------------------------------------------------- */

describe("RLS: applications and enrolments", () => {
  it("scopes application reads to applicant, job owner, or admin", async () => {
    await actAs(UUID.aisyah);
    expect(await ids(`select id from public.applications order by id`)).toEqual(["app-1"]);

    await actAs(UUID.daniel);
    expect(await ids(`select id from public.applications order by id`)).toEqual(["app-2", "app-3"]);

    await actAs(UUID.uniA);
    expect(await ids(`select id from public.applications order by id`)).toEqual([]);

    await actAs(UUID.employerApproved);
    expect(await ids(`select id from public.applications order by id`)).toEqual(["app-1", "app-2", "app-3"]);

    await actAs(UUID.employerPending);
    expect(await ids(`select id from public.applications order by id`)).toEqual([]);

    await actAs(UUID.admin);
    expect(await ids(`select id from public.applications order by id`)).toEqual(["app-1", "app-2", "app-3"]);
  });

  it("enforces one application per job, visible-job-only inserts, unique constraint and column-level updates", async () => {
    await actAs(UUID.daniel);
    // Duplicate application to j-live.
    await expectDbError(
      db.query(`insert into public.applications (id, job_id, graduate_id) values ('app-dup', 'j-live', $1)`, [GRAD.daniel]),
      "23505"
    );
    // Applying on behalf of someone else.
    await expectDbError(
      db.query(`insert into public.applications (id, job_id, graduate_id) values ('app-spoof', 'j-live-2', $1)`, [GRAD.aisyah]),
      "42501"
    );
    // Applying to an unmoderated job.
    await expectDbError(
      db.query(`insert into public.applications (id, job_id, graduate_id) values ('app-pending', 'j-pending', $1)`, [GRAD.daniel]),
      "42501"
    );
    // Starting in a non-submitted state.
    await expectDbError(
      db.query(`insert into public.applications (id, job_id, graduate_id, status) values ('app-offer', 'j-live-2', $1, 'offered')`, [
        GRAD.daniel,
      ]),
      "42501"
    );

    // Withdrawing own application is allowed...
    await actAs(UUID.aisyah);
    await db.query(`update public.applications set status = 'withdrawn', history = '[{"status":"withdrawn"}]'::jsonb where id = 'app-1'`);
    await asSuperuser();
    expect((await db.query<Row>(`select status from public.applications where id = 'app-1'`)).rows[0].status).toBe("withdrawn");

    // ...but a withdrawn application cannot be moved back to submitted by the graduate.
    await actAs(UUID.aisyah);
    await expectDbError(db.query(`update public.applications set status = 'submitted' where id = 'app-1'`), "42501");
    // Identity columns are outside the update grant.
    await expectDbError(db.query(`update public.applications set graduate_id = $1 where id = 'app-1'`, [GRAD.daniel]), "42501");
    await expectDbError(db.query(`update public.applications set cover_note = 'note' where id = 'app-1'`), "42501");
    // Other people's applications are untouched (0 rows).
    const other = await db.query(`update public.applications set status = 'withdrawn', history = '[]'::jsonb where id = 'app-2'`);
    expect(other.affectedRows ?? 0).toBe(0);

    // Job owners can move applications to their jobs through the pipeline.
    await actAs(UUID.employerApproved);
    await db.query(`update public.applications set status = 'review', history = '[{"status":"review"}]'::jsonb where id = 'app-3'`);
    await asSuperuser();
    expect((await db.query<Row>(`select status from public.applications where id = 'app-3'`)).rows[0].status).toBe("review");

    await actAs(UUID.employerApproved);
    const notOwned = await db.query(
      `update public.applications set status = 'rejected', history = '[]'::jsonb where id = 'app-1'`
    );
    // app-1 belongs to j-live (owned), so it IS updatable; test an unowned job instead.
    expect(notOwned.affectedRows ?? 0).toBe(1);

    await actAs(UUID.employerPending);
    const pendingEmployerUpdate = await db.query(
      `update public.applications set status = 'rejected', history = '[]'::jsonb where id = 'app-2'`
    );
    expect(pendingEmployerUpdate.affectedRows ?? 0).toBe(0);

    // Graduates cannot delete applications; employers cannot change identity columns.
    await actAs(UUID.aisyah);
    await expectDbError(db.query(`delete from public.applications where id = 'app-1'`), "42501");
    await actAs(UUID.employerApproved);
    await expectDbError(db.query(`update public.applications set graduate_id = $1 where id = 'app-2'`, [GRAD.aisyah]), "42501");

    // Restore state.
    await asSuperuser();
    await db.query(`update public.applications set status = 'submitted', history = '[]'::jsonb where id in ('app-1', 'app-2')`);
    await db.query(`update public.applications set status = 'submitted', history = '[]'::jsonb where id = 'app-3'`);
  });

  it("scopes programmes and enrolments by visibility, ownership and university", async () => {
    await actAs(UUID.aisyah);
    expect(await ids(`select id from public.programmes order by id`)).toEqual(["p-visible", "p-visible-2"]);
    expect(await ids(`select id from public.enrolments order by id`)).toEqual(["en-1", "en-3"]);

    await actAs(UUID.daniel);
    expect(await ids(`select id from public.programmes order by id`)).toEqual(["p-visible", "p-visible-2"]);
    expect(await ids(`select id from public.enrolments order by id`)).toEqual(["en-2", "en-4", "en-5"]);

    await actAs(UUID.uniA);
    expect(await ids(`select id from public.programmes order by id`)).toEqual(["p-uni-a", "p-visible", "p-visible-2"]);
    expect(await ids(`select id from public.enrolments order by id`)).toEqual(["en-1", "en-3", "en-6"]);

    await actAs(UUID.uniB);
    expect(await ids(`select id from public.programmes order by id`)).toEqual(["p-uni-b", "p-visible", "p-visible-2"]);
    expect(await ids(`select id from public.enrolments order by id`)).toEqual(["en-2", "en-4", "en-5"]);

    await actAs(UUID.employerApproved);
    expect(await ids(`select id from public.programmes order by id`)).toEqual(["p-emp", "p-visible", "p-visible-2"]);
    expect(await ids(`select id from public.enrolments order by id`)).toEqual(["en-5"]);

    await actAs(UUID.employerPending);
    expect(await ids(`select id from public.programmes order by id`)).toEqual(["p-visible", "p-visible-2"]);
    expect(await ids(`select id from public.enrolments order by id`)).toEqual([]);

    await actAs(UUID.admin);
    expect(await ids(`select id from public.programmes order by id`)).toEqual([
      "p-emp",
      "p-hidden",
      "p-uni-a",
      "p-uni-b",
      "p-visible",
      "p-visible-2",
    ]);
    expect(await ids(`select id from public.enrolments order by id`)).toEqual([
      "en-1",
      "en-2",
      "en-3",
      "en-4",
      "en-5",
      "en-6",
    ]);

    // Providers can create only their own programmes.
    await actAs(UUID.uniA);
    await db.query(
      `insert into public.programmes (id, title, provider, provider_type, provider_id, visible)
       values ('p-uni-a-2', 'UTSM New Course', 'UTSM', 'university', 'u-utsm', true)`
    );
    await expectDbError(
      db.query(
        `insert into public.programmes (id, title, provider, provider_type, provider_id, visible)
         values ('p-uni-spoof', 'Spoof', 'UM', 'university', 'u-um', true)`
      ),
      "42501"
    );
    await expectDbError(
      db.query(
        `insert into public.programmes (id, title, provider, provider_type, provider_id, visible)
         values ('p-platform-spoof', 'Spoof', 'X', 'platform', null, true)`
      ),
      "42501"
    );
    // Ownership columns cannot be reassigned.
    await expectDbError(db.query(`update public.programmes set provider_id = 'u-um' where id = 'p-uni-a'`), "42501");
    // Other providers' programmes are not updatable.
    const otherProgramme = await db.query(`update public.programmes set title = 'Hijacked' where id = 'p-uni-b'`);
    expect(otherProgramme.affectedRows ?? 0).toBe(0);

    await actAs(UUID.employerApproved);
    await db.query(
      `insert into public.programmes (id, title, provider, provider_type, provider_id, visible)
       values ('p-emp-2', 'Nusantara New Course', 'Nusantara', 'employer', 'e-approved', true)`
    );
    await db.query(`update public.programmes set title = 'Nusantara Edited', visible = false where id = 'p-emp-2'`);
    await asSuperuser();
    expect((await db.query<Row>(`select title, visible from public.programmes where id = 'p-emp-2'`)).rows[0]).toEqual({
      title: "Nusantara Edited",
      visible: false,
    });

    // Graduates can enrol only themselves in visible programmes, once.
    await actAs(UUID.mei);
    await db.query(`insert into public.enrolments (id, programme_id, graduate_id) values ('en-7', 'p-visible-2', $1)`, [GRAD.mei]);
    await expectDbError(
      db.query(`insert into public.enrolments (id, programme_id, graduate_id) values ('en-8', 'p-visible-2', $1)`, [GRAD.mei]),
      "23505"
    );
    await expectDbError(
      db.query(`insert into public.enrolments (id, programme_id, graduate_id) values ('en-spoof', 'p-visible-2', $1)`, [GRAD.aisyah]),
      "42501"
    );
    await expectDbError(
      db.query(`insert into public.enrolments (id, programme_id, graduate_id) values ('en-hidden', 'p-hidden', $1)`, [GRAD.mei]),
      "42501"
    );
    await expectDbError(
      db.query(`insert into public.enrolments (id, programme_id, graduate_id) values ('en-uni-hidden', 'p-uni-a', $1)`, [GRAD.mei]),
      "42501"
    );

    // Own enrolments can be progressed; identity columns and other rows cannot.
    await actAs(UUID.aisyah);
    await db.query(`update public.enrolments set progress = 100, status = 'completed', completed_at = now() where id = 'en-1'`);
    await expectDbError(db.query(`update public.enrolments set graduate_id = $1 where id = 'en-1'`, [GRAD.mei]), "42501");
    await expectDbError(db.query(`update public.enrolments set programme_id = 'p-visible-2' where id = 'en-1'`), "42501");
    const otherEnrolment = await db.query(`update public.enrolments set progress = 10 where id = 'en-2'`);
    expect(otherEnrolment.affectedRows ?? 0).toBe(0);
    await expectDbError(db.query(`delete from public.enrolments where id = 'en-1'`), "42501");

    await actAs(UUID.employerApproved);
    const providerEnrolmentUpdate = await db.query(`update public.enrolments set progress = 10 where id = 'en-5'`);
    expect(providerEnrolmentUpdate.affectedRows ?? 0).toBe(0);

    // Admin cannot write programmes unless through the admin policy (which exists);
    // authenticated admins still cannot write enrolments outside own-application rules.
    await actAs(UUID.admin);
    const adminEnrolmentUpdate = await db.query(`update public.enrolments set progress = 10 where id = 'en-5'`);
    expect(adminEnrolmentUpdate.affectedRows ?? 0).toBe(0);
  });
});

/* -------------------------------------------------------------------------- */

describe("RLS: career milestones", () => {
  it("limits reads to owner, their university and admin, and writes to the owner", async () => {
    await actAs(UUID.aisyah);
    expect(await ids(`select id from public.career_milestones order by id`)).toEqual(["m-1"]);

    await actAs(UUID.uniA);
    expect(await ids(`select id from public.career_milestones order by id`)).toEqual(["m-1", "m-3"]);

    await actAs(UUID.uniB);
    expect(await ids(`select id from public.career_milestones order by id`)).toEqual(["m-2"]);

    await actAs(UUID.employerApproved);
    expect(await ids(`select id from public.career_milestones order by id`)).toEqual([]);

    await actAs(UUID.daniel);
    expect(await ids(`select id from public.career_milestones order by id`)).toEqual(["m-2"]);

    await actAs(UUID.admin);
    expect(await ids(`select id from public.career_milestones order by id`)).toEqual(["m-1", "m-2", "m-3"]);

    await actAs(UUID.aisyah);
    await db.query(`insert into public.career_milestones (id, graduate_id, title, category) values ('m-4', $1, 'Learn SQL', 'Skills')`, [
      GRAD.aisyah,
    ]);
    await expectDbError(
      db.query(`insert into public.career_milestones (id, graduate_id, title, category) values ('m-spoof', $1, 'Spoof', 'Skills')`, [
        GRAD.daniel,
      ]),
      "42501"
    );
    await db.query(`update public.career_milestones set status = 'done' where id = 'm-4'`);
    const other = await db.query(`update public.career_milestones set status = 'done' where id = 'm-2'`);
    expect(other.affectedRows ?? 0).toBe(0);
    // DELETE is granted to authenticated, so RLS simply makes other rows invisible.
    const otherDelete = await db.query(`delete from public.career_milestones where id = 'm-2'`);
    expect(otherDelete.affectedRows ?? 0).toBe(0);
    await db.query(`delete from public.career_milestones where id = 'm-4'`);

    // Universities can read but not modify.
    await actAs(UUID.uniA);
    const uniInsert = await db
      .query(`insert into public.career_milestones (id, graduate_id, title, category) values ('m-uni', $1, 'Nope', 'Career')`, [
        GRAD.aisyah,
      ])
      .then(
        () => "inserted",
        (error: { code?: string }) => error.code
      );
    expect(uniInsert).toBe("42501");
    const uniUpdate = await db.query(`update public.career_milestones set status = 'done' where id = 'm-1'`);
    expect(uniUpdate.affectedRows ?? 0).toBe(0);
  });
});

/* -------------------------------------------------------------------------- */

describe("RLS: verification tables", () => {
  it("exposes attested verified skills within read scope, pending rows only to the owner/admin, and no client writes", async () => {
    await asSuperuser();
    await db.exec(`
      insert into public.verified_skills
        (graduate_id, skill_id, third_party_level, third_party_issuer, third_party_verified_at, status,
         ai_audit_level, ai_confidence_score, ai_model_used, ai_artifact_hash, ai_audited_at)
      values
        ('g-aisyah', 'dataviz', 4, 'talent-bank', '2026-02-20T00:00:00Z', 'attested',
         2, 40, 'glm-5.3', 'hash-a1', '2026-02-21T00:00:00Z'),
        ('g-aisyah', 'excel', 5, 'talent-bank', '2026-02-20T00:00:00Z', 'pending', null, null, null, null, null),
        ('g-daniel', 'python', null, null, null, 'attested', 4, 80, 'glm-5.3', 'hash-d1', '2026-02-21T00:00:00Z'),
        ('g-daniel', 'git', 3, 'talent-bank', '2026-02-20T00:00:00Z', 'pending', null, null, null, null, null),
        ('g-mei', 'communication', 3, 'talent-bank', '2026-02-20T00:00:00Z', 'attested', null, null, null, null, null);

      insert into public.audit_runs
        (id, graduate_id, skill_id, artifact_url, artifact_hash, rubric_json, provenance_json, llm_output_json, model_used)
      values
        ('00000000-0000-0000-0000-00000000a001', 'g-aisyah', 'dataviz', 'https://github.com/aisyah/dataviz',
         'audit-hash-aisyah-dataviz', '{}', '{}', '{}', 'glm-5.3'),
        ('00000000-0000-0000-0000-00000000a002', 'g-daniel', 'python', 'https://github.com/daniel/py',
         'audit-hash-daniel-py', '{}', '{}', '{}', 'glm-5.3');

      insert into public.third_party_events
        (issuer, event_id, graduate_id, skill_id, level, issued_at, payload)
      values
        ('talent-bank', 'evt-rls-1', 'g-aisyah', 'dataviz', 4, '2026-02-20T00:00:00Z', '{}'),
        ('talent-bank', 'evt-rls-2', 'g-daniel', 'python', 4, '2026-02-20T00:00:00Z', '{}');
    `);

    await actAs(UUID.aisyah);
    expect(await ids(`select graduate_id || ':' || skill_id as id from public.verified_skills where skill_id in ('dataviz','excel','python','git','communication') order by 1`)).toEqual([
      "g-aisyah:dataviz",
      "g-aisyah:excel", // pending, own
    ]);
    expect(await ids(`select id::text as id from public.audit_runs order by id`)).toEqual([
      "00000000-0000-0000-0000-00000000a001",
    ]);
    expect(await ids(`select event_id as id from public.third_party_events order by event_id`)).toEqual([]);

    await actAs(UUID.daniel);
    expect(await ids(`select graduate_id || ':' || skill_id as id from public.verified_skills where skill_id in ('dataviz','excel','python','git','communication') order by 1`)).toEqual([
      "g-daniel:git", // pending, own
      "g-daniel:python",
    ]);

    await actAs(UUID.uniA);
    // Aisyah + Mei are in scope, but Aisyah's pending excel row is hidden.
    expect(await ids(`select graduate_id || ':' || skill_id as id from public.verified_skills where skill_id in ('dataviz','excel','python','git','communication') order by 1`)).toEqual([
      "g-aisyah:dataviz",
      "g-mei:communication",
    ]);
    expect(await ids(`select id::text as id from public.audit_runs order by id`)).toEqual([]);
    expect(await ids(`select event_id as id from public.third_party_events order by event_id`)).toEqual([]);

    await actAs(UUID.uniB);
    expect(await ids(`select graduate_id || ':' || skill_id as id from public.verified_skills where skill_id in ('dataviz','excel','python','git','communication') order by 1`)).toEqual([
      "g-daniel:python", // pending g-daniel:git hidden
    ]);

    await actAs(UUID.employerApproved);
    expect(await ids(`select graduate_id || ':' || skill_id as id from public.verified_skills where skill_id in ('dataviz','excel','python','git','communication') order by 1`)).toEqual([
      "g-aisyah:dataviz",
      "g-daniel:python",
    ]);
    expect(await ids(`select id::text as id from public.audit_runs`)).toEqual([]);

    await actAs(UUID.admin);
    expect(await ids(`select graduate_id || ':' || skill_id as id from public.verified_skills where skill_id in ('dataviz','excel','python','git','communication') order by 1`)).toEqual([
      "g-aisyah:dataviz",
      "g-aisyah:excel",
      "g-daniel:git",
      "g-daniel:python",
      "g-mei:communication",
    ]);
    expect(await ids(`select id::text as id from public.audit_runs order by id`)).toHaveLength(2);
    expect(
      await ids(`select event_id as id from public.third_party_events where event_id like 'evt-rls-%' order by event_id`)
    ).toEqual(["evt-rls-1", "evt-rls-2"]);

    // Even the admin app role cannot bypass the server-only write boundary.
    await actAs(UUID.admin);
    await expectDbError(
      db.query(`insert into public.third_party_events (issuer, event_id, graduate_id, skill_id, level, issued_at, payload) values ('x', 'evt-client', $1, 'sql', 5, now(), '{}')`, [
        GRAD.aisyah,
      ]),
      "42501"
    );
    await expectDbError(db.query(`update public.audit_runs set model_used = 'fake' where graduate_id = $1`, [GRAD.aisyah]), "42501");
    await expectDbError(db.query(`delete from public.verified_skills where graduate_id = $1`, [GRAD.aisyah]), "42501");

    // service_role (the backend) sees and can manage everything.
    await asSuperuser();
    await actAsDbRole("service_role");
    expect(await ids(`select graduate_id || ':' || skill_id as id from public.verified_skills where skill_id in ('dataviz','excel','python','git','communication') order by 1`)).toHaveLength(5);
    expect(await ids(`select id::text as id from public.audit_runs order by id`)).toHaveLength(2);
    expect(
      await ids(`select event_id as id from public.third_party_events where event_id like 'evt-rls-%' order by event_id`)
    ).toHaveLength(2);
    await asSuperuser();
  });
});

/* -------------------------------------------------------------------------- */

describe("constraints behind the add-ons", () => {
  it("enforces profiles role links, job salary ranges, unique audit hashes and privacy scoping", async () => {
    await asSuperuser();

    // profiles_role_link
    await db.query(`insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f1', 'new@test')`);
    await expectDbError(
      db.query(
        `insert into public.profiles (id, role, graduate_id, verified_email)
         values ('00000000-0000-0000-0000-0000000000f1', 'admin', 'g-aisyah', 'new@test')`
      ),
      "23514"
    );
    await expectDbError(
      db.query(
        `insert into public.profiles (id, role, graduate_id, university_id, verified_email)
         values ('00000000-0000-0000-0000-0000000000f1', 'graduate', 'g-aisyah', 'u-utsm', 'new@test')`
      ),
      "23514"
    );

    // Salary ordering.
    await expectDbError(
      db.query(
        `insert into public.jobs
          (id, employer_id, title, industry, category_id, location, employment_type, salary_min, salary_max, min_education)
         values ('j-bad-salary', 'e-approved', 'Bad', 'Technology', 'data', 'Kuala Lumpur', 'Full-time', 5000, 3000, 'bachelor')`
      ),
      "23514"
    );

    // Audit hash uniqueness is the database-level idempotency guard.
    await expectDbError(
      db.query(
        `insert into public.audit_runs (graduate_id, skill_id, artifact_url, artifact_hash, rubric_json, llm_output_json, model_used)
         values ($1, 'dataviz', 'https://github.com/aisyah/dataviz', $2, '{}', '{}', 'glm-5.3')`,
        [GRAD.aisyah, "audit-hash-aisyah-dataviz"]
      ),
      "23505"
    );

    // Third-party event key uniqueness.
    await expectDbError(
      db.query(
        `insert into public.third_party_events (issuer, event_id, graduate_id, skill_id, level, issued_at, payload)
         values ('talent-bank', 'evt-rls-1', $1, 'sql', 4, now(), '{}')`,
        [GRAD.aisyah]
      ),
      "23505"
    );

    // Duplicate enrolments and applications are impossible even for superuser.
    await expectDbError(
      db.query(`insert into public.enrolments (id, programme_id, graduate_id) values ('en-dup', 'p-visible', $1)`, [GRAD.aisyah]),
      "23505"
    );
    await expectDbError(
      db.query(`insert into public.applications (id, job_id, graduate_id) values ('app-dup-root', 'j-live', $1)`, [GRAD.aisyah]),
      "23505"
    );

    // Check constraint on enrolment progress.
    await expectDbError(
      db.query(`insert into public.enrolments (id, programme_id, graduate_id, progress) values ('en-bad-progress', 'p-visible-2', $1, 101)`, [
        GRAD.aisyah,
      ]),
      "23514"
    );

    // One university per graduate, enforced by FK.
    await expectDbError(
      db.query(`update public.graduates set university_id = 'u-missing' where id = $1`, [GRAD.aisyah]),
      "23503"
    );
  });
});
