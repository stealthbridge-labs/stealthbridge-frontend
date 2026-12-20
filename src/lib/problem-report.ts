/**
 * "Report a problem": a person's own words, sent through the same endpoint and
 * rules as automatic error reports (POST /v1/client-errors: scrubbed again on
 * the server, rate limited, kept 30 days). Everything that could identify an
 * account or a payment is removed here first, and the form shows the exact
 * text before it is sent.
 */
import { safeRoute, userAgentFamily } from "./error-report.ts";
import { API_BASE } from "./status.ts";

export const STEPS = ["Connecting or signing in", "Opening the private balance", "Adding funds", "Sending", "Receiving", "Moving to public", "Cash in or cash out", "Business workspace", "Something else"] as const;
export const MAX_TEXT = 600;
export const MAX_CONTACT = 80;
/** The server keeps 300 characters of a report, so longer ones are sent in parts. */
const PART = 290;

/** Mirrors the backend's scrubber (client_errors.rs) and is stricter about shortened addresses and small amounts. */
const RULES: [RegExp, string][] = [
  [/((?:https?:\/\/|\/)[^\s?#]*)[?#]\S*/g, "$1"],
  [/sbz1:?[0-9a-f:]*/gi, "[address]"],
  [/\b[GCMSTXPBL][A-Z2-7]{2,}\s?(?:…|\.{2,})\s?[A-Z2-7]{3,}/g, "[address]"],
  [/[A-Z2-7]{56,}/g, "[key]"],
  [/(?:0x)?[0-9a-f]{32,}/gi, "[hex]"],
  [/[A-Za-z0-9+/_-]{41,}={0,2}/g, "[blob]"],
  [/\b(?:[a-z]{3,8}[ \t\r\n,;]+){11,}[a-z]{3,8}\b/gi, "[phrase]"],
  [/[0-9]+(?:[.,_][0-9]+)+|\.[0-9]+|[0-9]{4,}/g, "[n]"],
  [/[€$£]\s?[0-9]+|[0-9]+\s?(?:eurc|usdc|xlm|euros?|eur|usd|dollars?|lumens?)\b/gi, "[amount]"],
];
export function scrub(text: string): string {
  return RULES.reduce((t, [re, to]) => t.replace(re, to), text).split(/\s+/).filter(Boolean).join(" ");
}

export type Problem = { step: string; text: string; contact: string; errorCode: string | null };
/** The exact text that is sent. */
export function reportText({ step, text, contact, errorCode }: Problem): string {
  return [`Step: ${step}.`, errorCode ? `Error code: ${errorCode}.` : "", scrub(contact) ? `Contact: ${scrub(contact)}.` : "", scrub(text)].filter(Boolean).join(" ");
}
export function parts(text: string): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && line.length + 1 + word.length > PART) { out.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  return line ? [...out, line] : out;
}

/** Letters only: the scrubber would remove digits. */
export function newReportCode(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return Array.from(random(8), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ"[b % 24]).join("");
}

export class ReportFailed extends Error {}
const version = (v: string | undefined) => (v && /^[0-9A-Za-z][0-9A-Za-z.+_-]{0,23}$/.test(v) ? v : "unknown");

/** Sends every part, in order; throws ReportFailed with a plain message if one isn't accepted. */
export async function sendProblem(problem: Problem, code: string, fetchFn: typeof fetch = fetch): Promise<void> {
  for (const [i, message] of parts(reportText(problem)).entries()) {
    const res = await fetchFn(`${API_BASE}/v1/client-errors`, {
      method: "POST", headers: { "content-type": "application/json" }, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        code: `USER_REPORT.${code}.${"ABCDEFGH"[i] ?? "Z"}`, message, route: safeRoute(location.pathname),
        sdkVersion: version(process.env.NEXT_PUBLIC_SDK_VERSION), appVersion: version(process.env.NEXT_PUBLIC_APP_VERSION),
        userAgentFamily: userAgentFamily(navigator.userAgent),
      }),
    }).catch(() => null);
    if (res?.ok) continue;
    throw new ReportFailed(res?.status === 429 ? "Too many reports from this connection in the last hour. Try again later." : "Your report couldn't be sent right now. Your text is still here: try again in a moment.");
  }
}
