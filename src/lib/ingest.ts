import crypto from "node:crypto";
import { AppError, ERROR_CODES } from "@/lib/errors";

/**
 * Step 1 - Ingest & provenance check (curated from Gemini's src/lib/ingest.ts).
 *
 * Gemini's draft worked for a happy-path demo, but had several loopholes:
 *  - the URL regex matched any host containing "github.com/..." and ignored
 *    query strings/hashes;
 *  - one matching commit was enough (the plan said commit-history parity);
 *  - the 1-minute spread was too weak to catch burst dumps;
 *  - forks were never checked;
 *  - the first 12 blobs in the tree were downloaded *before* filtering, so
 *    images / lockfiles / dependencies could consume the whole file budget;
 *  - GitHub errors were collapsed into generic messages.
 *
 * Curated version: strict URL parsing, optional fork rejection, configurable
 * authorship + spread thresholds over the student's own commits, deterministic
 * source-file selection with size limits, and typed AppErrors.
 */

export interface RepoFile {
  path: string;
  content: string;
}

export interface IngestProvenance {
  repo: string;
  latestSha: string;
  commitsChecked: number;
  authoredCommits: number;
  spreadMinutes: number;
  fork: boolean;
  treeTruncated: boolean;
  filesSelected: string[];
}

export interface IngestResult {
  repoOwner: string;
  repoName: string;
  commitCount: number;
  latestSha: string;
  authoredCommitCount: number;
  spreadMinutes: number;
  artifactHash: string;
  files: RepoFile[];
  provenance: IngestProvenance;
}

export interface IngestOptions {
  fetch?: typeof fetch;
  githubToken?: string;
  maxFiles?: number;
  maxFileBytes?: number;
  maxFileChars?: number;
  minAuthoredCommits?: number;
  minSpreadMinutes?: number;
  allowForks?: boolean;
}

export const INGEST_DEFAULTS = {
  maxFiles: 12,
  maxFileBytes: 100_000,
  maxFileChars: 60_000,
  minAuthoredCommits: 2,
  minSpreadMinutes: 30,
  allowForks: false,
} as const;

const GITHUB_API = "https://api.github.com";
const GITHUB_RAW = "https://raw.githubusercontent.com";
const GITHUB_TIMEOUT_MS = 15_000;

const IGNORED_PATH_SEGMENTS = new Set([
  "node_modules",
  "vendor",
  "dist",
  "build",
  "out",
  ".next",
  "coverage",
  ".git",
  ".venv",
  "venv",
  "__pycache__",
  "target",
  ".gradle",
  ".idea",
  ".vscode",
]);

const IGNORED_PATH_PATTERNS = [
  /(^|\/)package-lock\.json$/i,
  /(^|\/)yarn\.lock$/i,
  /(^|\/)pnpm-lock\.yaml$/i,
  /(^|\/)poetry\.lock$/i,
  /(^|\/)Cargo\.lock$/i,
  /\.min\.(js|css)$/i,
  /\.map$/i,
  /\.(png|jpe?g|gif|svg|ico|pdf|zip|gz|tgz|tar|woff2?|ttf|eot|mp4|mov|mp3|wav|exe|dll|so|dylib|jar|class|pyc|pbix|xlsx?|docx?|pptx?)$/i,
];

const SOURCE_EXTENSIONS =
  /\.(ts|tsx|js|jsx|mjs|cjs|py|java|kt|kts|go|rs|rb|php|cs|cpp|cc|c|h|hpp|sql|ipynb|md|mdx|json|ya?ml|toml|html|css|scss|sh|tf|vue|svelte|txt|xml)$/i;

const EXTENSIONLESS_SOURCE_FILES = new Set([".gitignore", "dockerfile", "makefile", "procfile"]);

const NAME_PRIORITY: Array<[RegExp, number]> = [
  [/^readme(\.|$)/i, 0],
  [/(^|\/)(src|app|lib|components|server|api|pages|routes|services)\//i, 1],
  [/(^|\/)(__tests__|tests?|spec)\/|\.(test|spec)\.[^.]+$/i, 2],
  [/(^|\/)(package\.json|pyproject\.toml|requirements[^/]*\.txt|pom\.xml|build\.gradle(?:\.kts)?|go\.mod|Cargo\.toml)$/i, 3],
  [/(^|\/)(\.gitignore|\.github\/workflows\/.*|Dockerfile|docker-compose\.ya?ml|README[^/]*)$/i, 4],
];

export function parseGitHubRepoUrl(input: string): { owner: string; repo: string } {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new AppError(ERROR_CODES.INVALID_URL, "Enter a valid GitHub repository URL.", 400);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new AppError(ERROR_CODES.INVALID_URL, "GitHub repository URL must use http(s).", 400);
  }
  if (url.username || url.password) {
    throw new AppError(ERROR_CODES.INVALID_URL, "GitHub repository URL must not contain credentials.", 400);
  }
  const host = url.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") {
    throw new AppError(ERROR_CODES.INVALID_URL, "Only github.com repository URLs are supported.", 400);
  }
  const segments = url.pathname.split("/").filter(Boolean);
  if (segments.length !== 2) {
    throw new AppError(
      ERROR_CODES.INVALID_URL,
      "Use the repository root URL, e.g. https://github.com/owner/repo.",
      400
    );
  }
  const owner = segments[0];
  let repo = segments[1];
  if (repo.toLowerCase().endsWith(".git")) repo = repo.slice(0, -4);

  const validSegment = /^[A-Za-z0-9](?:[A-Za-z0-9_.-]{0,98}[A-Za-z0-9])?$/;
  if (!validSegment.test(owner) || !validSegment.test(repo)) {
    throw new AppError(ERROR_CODES.INVALID_URL, "GitHub owner or repository name is invalid.", 400);
  }
  return { owner, repo };
}

export function isSelectableRepoPath(
  path: string,
  size: number = 0,
  maxFileBytes: number = INGEST_DEFAULTS.maxFileBytes
): boolean {
  if (!path || size > maxFileBytes) return false;
  const segments = path.split("/");
  if (segments.some((segment) => IGNORED_PATH_SEGMENTS.has(segment))) return false;
  if (IGNORED_PATH_PATTERNS.some((pattern) => pattern.test(path))) return false;
  if (segments.length === 1 && EXTENSIONLESS_SOURCE_FILES.has(segments[0].toLowerCase())) return true;
  return SOURCE_EXTENSIONS.test(path);
}

function pathPriority(path: string): number {
  for (const [pattern, priority] of NAME_PRIORITY) {
    if (pattern.test(path)) return priority;
  }
  return 5;
}

export function selectSourcePaths(
  entries: Array<{ path: string; type: string; size?: number }>,
  maxFiles: number = INGEST_DEFAULTS.maxFiles,
  maxFileBytes: number = INGEST_DEFAULTS.maxFileBytes
): string[] {
  return entries
    .filter((entry) => entry.type === "blob")
    .filter((entry) => isSelectableRepoPath(entry.path, entry.size ?? 0, maxFileBytes))
    .map((entry) => entry.path)
    .sort((a, b) => pathPriority(a) - pathPriority(b) || a.localeCompare(b))
    .slice(0, maxFiles);
}

function githubHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Graduate360-Verification/1.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchGitHubJson<T>(
  fetchImpl: typeof fetch,
  url: string,
  token: string | undefined,
  notFoundMessage: string
): Promise<T> {
  let res: Response;
  try {
    res = await fetchImpl(url, {
      headers: githubHeaders(token),
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    });
  } catch {
    throw new AppError(
      ERROR_CODES.GITHUB_UNAVAILABLE,
      "Could not reach GitHub. Please try again shortly.",
      503
    );
  }

  if (res.status === 404) {
    throw new AppError(ERROR_CODES.REPO_NOT_AVAILABLE, notFoundMessage, 422);
  }
  if (res.status === 403 || res.status === 429) {
    throw new AppError(
      ERROR_CODES.GITHUB_UNAVAILABLE,
      "GitHub is rate-limiting requests right now. Try again later or configure GITHUB_TOKEN on the server.",
      503,
      { upstreamStatus: res.status }
    );
  }
  if (!res.ok) {
    throw new AppError(
      ERROR_CODES.GITHUB_UNAVAILABLE,
      `GitHub returned HTTP ${res.status}. Please try again shortly.`,
      503,
      { upstreamStatus: res.status }
    );
  }
  try {
    return (await res.json()) as T;
  } catch {
    throw new AppError(ERROR_CODES.GITHUB_UNAVAILABLE, "GitHub returned an unreadable response.", 503);
  }
}

interface GitHubCommit {
  sha?: string;
  commit?: { author?: { email?: string; date?: string }; message?: string };
}

interface GitHubTreeEntry {
  path: string;
  type: string;
  size?: number;
  sha?: string;
}

export async function ingestGitHubRepo(
  githubUrl: string,
  graduateId: string,
  skillId: string,
  verifiedEmail: string,
  options: IngestOptions = {}
): Promise<IngestResult> {
  const { owner, repo } = parseGitHubRepoUrl(githubUrl);
  const fetchImpl = options.fetch ?? fetch;
  const token = options.githubToken;
  const maxFiles = options.maxFiles ?? INGEST_DEFAULTS.maxFiles;
  const maxFileBytes = options.maxFileBytes ?? INGEST_DEFAULTS.maxFileBytes;
  const maxFileChars = options.maxFileChars ?? INGEST_DEFAULTS.maxFileChars;
  const minAuthoredCommits = options.minAuthoredCommits ?? INGEST_DEFAULTS.minAuthoredCommits;
  const minSpreadMinutes = options.minSpreadMinutes ?? INGEST_DEFAULTS.minSpreadMinutes;
  const allowForks = options.allowForks ?? INGEST_DEFAULTS.allowForks;

  if (!verifiedEmail || !verifiedEmail.trim()) {
    throw new AppError(
      ERROR_CODES.PROVENANCE_FAILED,
      "Your account has no verified email, so repository authorship cannot be checked.",
      422
    );
  }

  const encodedOwner = encodeURIComponent(owner);
  const encodedRepo = encodeURIComponent(repo);

  const metadata = await fetchGitHubJson<{ fork?: boolean; full_name?: string }>(
    fetchImpl,
    `${GITHUB_API}/repos/${encodedOwner}/${encodedRepo}`,
    token,
    "Repository not found. Make sure it exists and is public."
  );

  if (metadata.fork === true && !allowForks) {
    throw new AppError(
      ERROR_CODES.FORK_NOT_ALLOWED,
      "This repository is a fork. Submit a repository you authored rather than a copy of someone else's project.",
      422
    );
  }

  const commits = await fetchGitHubJson<GitHubCommit[]>(
    fetchImpl,
    `${GITHUB_API}/repos/${encodedOwner}/${encodedRepo}/commits?per_page=100`,
    token,
    "Could not read repository commits. Make sure the repository exists and is public."
  );

  if (!Array.isArray(commits) || commits.length === 0) {
    throw new AppError(ERROR_CODES.PROVENANCE_FAILED, "Repository has no commits.", 422);
  }

  const wantedEmail = verifiedEmail.trim().toLowerCase();
  const authored = commits.filter((commit) => {
    const email = commit.commit?.author?.email?.trim().toLowerCase();
    return Boolean(email) && email === wantedEmail;
  });

  if (authored.length < minAuthoredCommits) {
    throw new AppError(
      ERROR_CODES.PROVENANCE_FAILED,
      `Provenance failed: found ${authored.length} commit(s) authored with your verified email, but at least ${minAuthoredCommits} are required.`,
      422,
      { requiredAuthoredCommits: minAuthoredCommits, matchedCommits: authored.length }
    );
  }

  const authoredTimes = authored
    .map((commit) => {
      const time = Date.parse(commit.commit?.author?.date ?? "");
      return Number.isFinite(time) ? time : null;
    })
    .filter((time): time is number => time !== null);

  if (authoredTimes.length < minAuthoredCommits) {
    throw new AppError(
      ERROR_CODES.PROVENANCE_FAILED,
      "Provenance failed: commit timestamps could not be verified.",
      422
    );
  }

  const spreadMinutes = (Math.max(...authoredTimes) - Math.min(...authoredTimes)) / 60_000;
  if (spreadMinutes < minSpreadMinutes) {
    throw new AppError(
      ERROR_CODES.PROVENANCE_FAILED,
      `Provenance failed: your commits are only ${Math.round(spreadMinutes * 10) / 10} minute(s) apart; at least ${minSpreadMinutes} minutes of history is required to rule out a single burst dump.`,
      422,
      {
        requiredSpreadMinutes: minSpreadMinutes,
        spreadMinutes: Math.round(spreadMinutes * 10) / 10,
      }
    );
  }

  const latestSha = commits[0]?.sha;
  if (!latestSha || !/^[a-f0-9]{7,64}$/i.test(latestSha)) {
    throw new AppError(ERROR_CODES.GITHUB_UNAVAILABLE, "GitHub returned an invalid latest commit.", 503);
  }

  const artifactHash = crypto
    .createHash("sha256")
    .update(`${graduateId}:${skillId}:${latestSha}`)
    .digest("hex");

  const treeData = await fetchGitHubJson<{ tree?: GitHubTreeEntry[]; truncated?: boolean }>(
    fetchImpl,
    `${GITHUB_API}/repos/${encodedOwner}/${encodedRepo}/git/trees/${latestSha}?recursive=1`,
    token,
    "Could not read the repository file tree."
  );

  const selectedPaths = selectSourcePaths(treeData.tree ?? [], maxFiles, maxFileBytes);
  if (selectedPaths.length === 0) {
    throw new AppError(
      ERROR_CODES.NO_READABLE_FILES,
      "No readable source files were found in this repository. Submit a code project with source files or a README.",
      422
    );
  }

  const fetched = await Promise.all(
    selectedPaths.map(async (path): Promise<RepoFile | null> => {
      const encodedPath = path.split("/").map(encodeURIComponent).join("/");
      try {
        const res = await fetchImpl(`${GITHUB_RAW}/${encodedOwner}/${encodedRepo}/${latestSha}/${encodedPath}`, {
          headers: { "User-Agent": "Graduate360-Verification/1.0" },
          signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
        });
        if (!res.ok) return null;
        const text = await res.text();
        const content = text.slice(0, maxFileChars);
        return content.trim() ? { path, content } : null;
      } catch {
        return null;
      }
    })
  );

  const files = fetched.filter((file): file is RepoFile => file !== null);
  if (files.length === 0) {
    throw new AppError(
      ERROR_CODES.NO_READABLE_FILES,
      "None of the selected repository files could be downloaded. Please try again.",
      422
    );
  }

  const provenance: IngestProvenance = {
    repo: `${owner}/${repo}`,
    latestSha,
    commitsChecked: commits.length,
    authoredCommits: authored.length,
    spreadMinutes: Math.round(spreadMinutes * 10) / 10,
    fork: Boolean(metadata.fork),
    treeTruncated: Boolean(treeData.truncated),
    filesSelected: files.map((file) => file.path),
  };

  return {
    repoOwner: owner,
    repoName: repo,
    commitCount: commits.length,
    latestSha,
    authoredCommitCount: authored.length,
    spreadMinutes: provenance.spreadMinutes,
    artifactHash,
    files,
    provenance,
  };
}
