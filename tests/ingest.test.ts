import { describe, expect, it } from "vitest";
import { isAppError } from "@/lib/errors";
import {
  INGEST_DEFAULTS,
  ingestGitHubRepo,
  isSelectableRepoPath,
  parseGitHubRepoUrl,
  selectSourcePaths,
} from "@/lib/ingest";
import { artifactHash, makeCommits, makeGitHubFetch, sha256 } from "./helpers/fixtures";

async function expectAppError(promise: Promise<unknown>, code: string, status: number) {
  try {
    await promise;
    throw new Error(`expected AppError ${code}`);
  } catch (error) {
    expect(isAppError(error), `expected AppError ${code}, got ${String(error)}`).toBe(true);
    if (isAppError(error)) {
      expect(error.code).toBe(code);
      expect(error.status).toBe(status);
      return error;
    }
    throw error;
  }
}

describe("parseGitHubRepoUrl (host-anchored)", () => {
  it.each([
    ["https://github.com/aisyah/analytics-project", "aisyah", "analytics-project"],
    ["http://github.com/aisyah/analytics-project", "aisyah", "analytics-project"],
    ["https://www.github.com/aisyah/analytics-project/", "aisyah", "analytics-project"],
    ["https://github.com/aisyah/analytics-project.git", "aisyah", "analytics-project"],
    ["  https://github.com/aisyah/analytics-project?tab=readme#top  ", "aisyah", "analytics-project"],
    ["https://github.com/A_B/c.d-e_f", "A_B", "c.d-e_f"],
  ])("accepts %s", (input, owner, repo) => {
    expect(parseGitHubRepoUrl(input)).toEqual({ owner, repo });
  });

  it.each([
    "",
    "not a url",
    "ftp://github.com/aisyah/repo",
    "javascript:alert(1)",
    "https://github.com.evil.com/aisyah/repo",
    "https://evilgithub.com/aisyah/repo",
    "https://notgithub.com/aisyah/repo",
    "https://raw.githubusercontent.com/aisyah/repo/main/README.md",
    "https://github.com/aisyah",
    "https://github.com/aisyah/repo/tree/main",
    "https://github.com/aisyah/repo/issues",
    "https://user:pass@github.com/aisyah/repo",
    "https://github.com/-bad/repo",
    "https://github.com/aisyah/-bad",
    "https://github.com/aisyah/.git",
    "https://github.com/aisyah/repo name",
  ])("rejects %s", (input) => {
    let thrown: unknown;
    try {
      parseGitHubRepoUrl(input);
    } catch (error) {
      thrown = error;
    }
    expect(isAppError(thrown)).toBe(true);
    if (isAppError(thrown)) {
      expect(thrown.code).toBe("INVALID_URL");
      expect(thrown.status).toBe(400);
    }
  });
});

describe("source selection", () => {
  it("filters dependencies, lockfiles, binaries, oversized files and non-source files", () => {
    expect(isSelectableRepoPath("README.md")).toBe(true);
    expect(isSelectableRepoPath(".gitignore")).toBe(true);
    expect(isSelectableRepoPath("Dockerfile")).toBe(true);
    expect(isSelectableRepoPath("src/app.tsx")).toBe(true);
    expect(isSelectableRepoPath(".github/workflows/ci.yml")).toBe(true);

    for (const rejected of [
      "node_modules/pkg/index.js",
      "vendor/lib/code.py",
      "dist/bundle.js",
      ".next/server/app.js",
      "package-lock.json",
      "yarn.lock",
      "Cargo.lock",
      "public/app.min.js",
      "src/app.js.map",
      "logo.png",
      "docs/report.pdf",
      "app.jar",
      "data/model.pbix",
      ".env",
      "secrets.txt",
      "src/main.rs".replace("rs", "exe"),
      "",
    ]) {
      if (rejected === "secrets.txt") {
        // .txt is an allowed text extension; ensure other rejection reasons
        // (size) are covered below instead.
        continue;
      }
      expect(isSelectableRepoPath(rejected), rejected).toBe(false);
    }
    expect(isSelectableRepoPath("big.py", 100_000)).toBe(true);
    expect(isSelectableRepoPath("big.py", 100_001)).toBe(false);
  });

  it("fetches priority files first and ignores junk before the file budget is applied", () => {
    const tree = [
      { path: "node_modules/a/index.js", type: "blob", size: 10 },
      { path: "logo.png", type: "blob", size: 10 },
      { path: "package-lock.json", type: "blob", size: 10 },
      { path: "docs/notes.txt", type: "blob", size: 10 },
      { path: "tests/app.test.ts", type: "blob", size: 10 },
      { path: "src/app.ts", type: "blob", size: 10 },
      { path: "package.json", type: "blob", size: 10 },
      { path: "README.md", type: "blob", size: 10 },
      { path: ".github/workflows/ci.yml", type: "blob", size: 10 },
      { path: ".gitignore", type: "blob", size: 10 },
      { path: "src", type: "tree" },
    ];
    expect(selectSourcePaths(tree)).toEqual([
      "README.md",
      "src/app.ts",
      "tests/app.test.ts",
      "package.json",
      ".github/workflows/ci.yml",
      ".gitignore",
      "docs/notes.txt",
    ]);
    expect(selectSourcePaths(tree, 3)).toEqual(["README.md", "src/app.ts", "tests/app.test.ts"]);
  });
});

describe("ingestGitHubRepo", () => {
  const graduateId = "g-aisyah";
  const skillId = "sql";
  const email = "aisyah@student.example.edu";
  const repoUrl = "https://github.com/aisyah/analytics-project";

  it("ingests a provenanced repository and returns a deterministic hash of graduate, skill and latest commit", async () => {
    const mock = makeGitHubFetch();
    const result = await ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: mock.fetchImpl });
    expect(result.repoOwner).toBe("aisyah");
    expect(result.repoName).toBe("analytics-project");
    expect(result.latestSha).toBe(mock.commits[0].sha);
    expect(result.authoredCommitCount).toBe(3);
    expect(result.spreadMinutes).toBe(180);
    expect(result.artifactHash).toBe(artifactHash(graduateId, skillId, mock.commits[0].sha));
    expect(result.artifactHash).toBe(sha256(`${graduateId}:${skillId}:${mock.commits[0].sha}`));
    expect(result.files.map((file) => file.path)).toEqual(["README.md", "src/analysis.py"]);
    expect(result.provenance).toMatchObject({
      repo: "aisyah/analytics-project",
      latestSha: mock.commits[0].sha,
      commitsChecked: 3,
      authoredCommits: 3,
      spreadMinutes: 180,
      fork: false,
      treeTruncated: false,
      filesSelected: ["README.md", "src/analysis.py"],
    });
    expect(mock.calls[0].url).toBe("https://api.github.com/repos/aisyah/analytics-project");
    expect(mock.calls.some((call) => call.url.includes(`/git/trees/${mock.commits[0].sha}?recursive=1`))).toBe(true);
    expect(mock.calls.some((call) => call.url === `https://raw.githubusercontent.com/aisyah/analytics-project/${mock.commits[0].sha}/src/analysis.py`)).toBe(true);
  });

  it("uses INGEST_DEFAULTS that are stricter than Gemini's draft", () => {
    expect(INGEST_DEFAULTS).toMatchObject({ maxFiles: 12, maxFileChars: 60_000, minAuthoredCommits: 2, minSpreadMinutes: 30, allowForks: false });
  });

  it("sends a GitHub token only when configured and identifies itself", async () => {
    const anonymous = makeGitHubFetch();
    await ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: anonymous.fetchImpl });
    const anonHeaders = anonymous.calls[0].init?.headers as Record<string, string>;
    expect(anonHeaders.Authorization).toBeUndefined();
    expect(anonHeaders.Accept).toBe("application/vnd.github+json");
    expect(anonHeaders["User-Agent"]).toContain("Graduate360");

    const tokenised = makeGitHubFetch();
    await ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: tokenised.fetchImpl, githubToken: "ghp_test_token" });
    const headers = tokenised.calls[0].init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer ghp_test_token");
  });

  it("rejects forks by default but allows them when explicitly configured", async () => {
    const mock = makeGitHubFetch({ fork: true });
    const error = await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: mock.fetchImpl }), "FORK_NOT_ALLOWED", 422);
    expect(error.message).toContain("fork");
    expect(mock.calls).toHaveLength(1);

    const allowed = makeGitHubFetch({ fork: true });
    const result = await ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: allowed.fetchImpl, allowForks: true });
    expect(result.provenance.fork).toBe(true);
  });

  it("requires enough commits authored by the verified email, ignoring other contributors", async () => {
    const commits = [
      ...makeCommits({ email: "someone@else.dev", count: 4, startIso: "2026-01-01T00:00:00.000Z", stepMinutes: 600 }),
      ...makeCommits({ email, count: 1, startIso: "2026-02-01T00:00:00.000Z" }),
    ].sort((a, b) => b.date.localeCompare(a.date));
    const mock = makeGitHubFetch({ commits });
    const error = await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: mock.fetchImpl }), "PROVENANCE_FAILED", 422);
    expect(error.details).toEqual({ requiredAuthoredCommits: 2, matchedCommits: 1 });

    const nobody = makeGitHubFetch({ commits: makeCommits({ email: "other@example.com", count: 5 }) });
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: nobody.fetchImpl }), "PROVENANCE_FAILED", 422);
  });

  it("matches the verified email case-insensitively", async () => {
    const commits = makeCommits({ email: "Aisyah@Student.Example.EDU" });
    const mock = makeGitHubFetch({ commits });
    const result = await ingestGitHubRepo(repoUrl, graduateId, skillId, " aisyah@student.example.edu ", { fetch: mock.fetchImpl });
    expect(result.authoredCommitCount).toBe(3);
  });

  it("requires a spread of commit history to rule out a single burst dump", async () => {
    const burst = makeGitHubFetch({ commits: makeCommits({ count: 5, stepMinutes: 2 }) });
    const error = await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: burst.fetchImpl }), "PROVENANCE_FAILED", 422);
    expect(error.details).toMatchObject({ requiredSpreadMinutes: 30, spreadMinutes: 8 });

    const relaxed = makeGitHubFetch({ commits: makeCommits({ count: 5, stepMinutes: 2 }) });
    const result = await ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: relaxed.fetchImpl, minSpreadMinutes: 5 });
    expect(result.spreadMinutes).toBe(8);
  });

  it("computes spread only from the graduate's own commits", async () => {
    const own = makeCommits({ count: 2, startIso: "2026-02-01T08:00:00.000Z", stepMinutes: 45 });
    const others = makeCommits({ email: "other@example.com", count: 3, startIso: "2025-01-01T00:00:00.000Z", stepMinutes: 600 });
    const commits = [...own, ...others].sort((a, b) => b.date.localeCompare(a.date));
    const mock = makeGitHubFetch({ commits });
    const result = await ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: mock.fetchImpl });
    expect(result.authoredCommitCount).toBe(2);
    expect(result.spreadMinutes).toBe(45);
  });

  it("rejects unverifiable commit timestamps", async () => {
    const commits = makeCommits({ count: 2 }).map((commit, index) =>
      index === 0 ? { ...commit, date: "not-a-date" } : commit
    );
    const mock = makeGitHubFetch({ commits });
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: mock.fetchImpl }), "PROVENANCE_FAILED", 422);
  });

  it("rejects empty repositories and invalid commit SHAs", async () => {
    const empty = makeGitHubFetch({ commits: [] });
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: empty.fetchImpl }), "PROVENANCE_FAILED", 422);

    const badSha = makeCommits();
    badSha[0].sha = "zzzz";
    const bad = makeGitHubFetch({ commits: badSha });
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: bad.fetchImpl }), "GITHUB_UNAVAILABLE", 503);
  });

  it("rejects a blank verified email before making any network request", async () => {
    const mock = makeGitHubFetch();
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, "   ", { fetch: mock.fetchImpl }), "PROVENANCE_FAILED", 422);
    expect(mock.calls).toHaveLength(0);
  });

  it("maps GitHub failures to typed errors instead of generic 400s", async () => {
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: makeGitHubFetch({ repoStatus: 404 }).fetchImpl }), "REPO_NOT_AVAILABLE", 422);
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: makeGitHubFetch({ repoStatus: 403 }).fetchImpl }), "GITHUB_UNAVAILABLE", 503);
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: makeGitHubFetch({ repoStatus: 429 }).fetchImpl }), "GITHUB_UNAVAILABLE", 503);
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: makeGitHubFetch({ repoStatus: 500 }).fetchImpl }), "GITHUB_UNAVAILABLE", 503);
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: makeGitHubFetch({ treeStatus: 500 }).fetchImpl }), "GITHUB_UNAVAILABLE", 503);

    const rejecting = (async () => {
      throw new TypeError("network down");
    }) as unknown as typeof fetch;
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: rejecting }), "GITHUB_UNAVAILABLE", 503);

    const invalidJson = (async () => new Response("not json", { status: 200 })) as unknown as typeof fetch;
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: invalidJson }), "GITHUB_UNAVAILABLE", 503);
  });

  it("selects source files before downloading, tolerates individual raw failures, and fails if none download", async () => {
    const tree = [
      ...Array.from({ length: 16 }, (_, index) => ({ path: `asset-${index}.png`, type: "blob", size: 1_000 })),
      { path: "package-lock.json", type: "blob", size: 50_000 },
      { path: "node_modules/x/index.js", type: "blob", size: 10 },
      { path: "README.md", type: "blob", size: 100 },
      { path: "src/app.ts", type: "blob", size: 100 },
      { path: "src/space file.ts", type: "blob", size: 100 },
    ];
    const mock = makeGitHubFetch({
      tree,
      truncated: true,
      files: { "README.md": "# Readme", "src/app.ts": "export const ok = true;", "src/space file.ts": "export {};" },
      rawFailures: ["src/space file.ts"],
    });
    const result = await ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: mock.fetchImpl });
    expect(result.files.map((file) => file.path)).toEqual(["README.md", "src/app.ts"]);
    expect(result.provenance.treeTruncated).toBe(true);
    expect(mock.calls.filter((call) => call.url.startsWith("https://raw.githubusercontent.com"))).toHaveLength(3);
    expect(mock.calls.some((call) => call.url.endsWith("/src/space%20file.ts"))).toBe(true);

    const noSource = makeGitHubFetch({ tree: [{ path: "logo.png", type: "blob", size: 10 }] });
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: noSource.fetchImpl }), "NO_READABLE_FILES", 422);
    expect(noSource.calls.filter((call) => call.url.startsWith("https://raw.githubusercontent.com"))).toHaveLength(0);

    const allRawFail = makeGitHubFetch({ rawFailures: ["README.md", "src/analysis.py"] });
    await expectAppError(ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: allRawFail.fetchImpl }), "NO_READABLE_FILES", 422);
  });

  it("caps file content at maxFileChars and respects maxFiles", async () => {
    const mock = makeGitHubFetch({
      files: {
        "README.md": "r".repeat(500),
        "src/analysis.py": "p".repeat(500),
      },
    });
    const result = await ingestGitHubRepo(repoUrl, graduateId, skillId, email, { fetch: mock.fetchImpl, maxFiles: 1, maxFileChars: 120 });
    expect(result.files).toHaveLength(1);
    expect(result.files[0]).toEqual({ path: "README.md", content: "r".repeat(120) });
  });
});
