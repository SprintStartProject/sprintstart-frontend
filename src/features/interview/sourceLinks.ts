const BARE_URL = /(?<!\]\()(?<![<"(])https?:\/\/[^\s<>"')\]]+/g;
const TRAILING_PUNCTUATION = /[.,;:!?]+$/;
const PROBE_MARKER = /^(\*\*)?P\d+\1\s*[—–-]\s*/gmu;
const PATH_IN_CODE = /`(?:[^`\s/]+\/)+([^`\s/]+)`/g;
const LINE_ANCHOR = /^#(?:L|lines-)(\d+)$/;

/** What a link to a file says in a few characters: `File.kt:57`, or the host when it names no file. */
export function sourceLinkLabel(url: string): string {
  try {
    const { hash, host, pathname } = new URL(url);
    const file = decodeURIComponent(pathname.split("/").filter(Boolean).pop() ?? host);
    const line = LINE_ANCHOR.exec(hash)?.[1];
    return line ? `${file}:${line}` : file;
  } catch {
    return url;
  }
}

/** The short form of a `path/to/File.kt:57` reference. */
export function placeLabel(place: string): string {
  return place.slice(place.lastIndexOf("/") + 1);
}

/**
 * What the leaver reads of the agent's words: addresses become short links, the internal probe marker
 * in front of a question goes, and a path in code shrinks to its file name. Links the agent already
 * wrote as Markdown are left as they are.
 */
export function shortenSourceLinks(text: string): string {
  return text
    .replace(/🔗\s*/gu, "")
    .replace(PROBE_MARKER, "")
    .replace(PATH_IN_CODE, "`$1`")
    .replace(BARE_URL, (match) => {
      const url = match.replace(TRAILING_PUNCTUATION, "");
      const rest = match.slice(url.length);
      return `[${sourceLinkLabel(url)}](${url})${rest}`;
    });
}
