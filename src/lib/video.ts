/** Classify a project's video or evidence link for the Showcase feed. No network calls. */

export type VideoKind = "youtube" | "vimeo" | "file" | "link" | "none";

export interface VideoSource {
  kind: VideoKind;
  /** iframe src for youtube/vimeo, direct src for file, or the original href for link. */
  src: string;
  /** The link to open in a new tab (always the original url). */
  href: string;
}

function youTubeId(url: URL): string | null {
  if (url.hostname === "youtu.be") return url.pathname.slice(1) || null;
  if (url.hostname.endsWith("youtube.com")) {
    if (url.pathname === "/watch") return url.searchParams.get("v");
    const m = url.pathname.match(/^\/(embed|shorts)\/([^/]+)/);
    if (m) return m[2];
  }
  return null;
}

function vimeoId(url: URL): string | null {
  if (!url.hostname.endsWith("vimeo.com")) return null;
  const m = url.pathname.match(/\/(\d+)/);
  return m ? m[1] : null;
}

export function resolveVideo(raw?: string): VideoSource {
  const value = (raw ?? "").trim();
  if (!value) return { kind: "none", src: "", href: "" };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { kind: "none", src: "", href: "" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { kind: "none", src: "", href: "" };

  const yt = youTubeId(url);
  if (yt) return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${yt}?rel=0&playsinline=1`, href: value };

  const vi = vimeoId(url);
  if (vi) return { kind: "vimeo", src: `https://player.vimeo.com/video/${vi}`, href: value };

  if (/\.(mp4|webm|ogg|mov)(\?|$)/i.test(url.pathname)) return { kind: "file", src: value, href: value };

  return { kind: "link", src: value, href: value };
}
