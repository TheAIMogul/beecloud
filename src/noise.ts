// The TV and background filter. Bee records whatever is playing nearby, so a share of "conversations"
// are TV, videos or chatter overheard in passing. Each finished conversation gets a score from several
// signals: whether the wearer speaks and how much back-and-forth there is, Bee's own summary, transcript
// tells (ads, station names, play-by-play), speech pace, quiet gaps and time of day. Weights were learned
// from 213 hand-labeled conversations (Oct to Dec 2026) and tested month against month: trained on one
// month and tested on the others, it hid no real conversations.
//
// Nothing is ever deleted. In "flag" mode (the default) items are only marked. In "hide" mode, likely-TV
// conversations drop out of lists, search and day summaries, and background stretches inside kept
// conversations are cut from transcripts. Every decision can be overridden, and overrides also live in R2
// so a rebuilt index keeps them.
import { loadRaw } from "./archive";
import { getKv, setKv } from "./db";
import { Env, HttpError, Json, badRequest } from "./env";

export type Verdict = "hide" | "review" | "keep";
export type FilterMode = "off" | "flag" | "hide";
export const FILTER_VERSION = "2";

const AD = /side effects|ask your doctor|talk to your doctor|call now|call today|terms (and conditions )?apply|limited time|act now|1-?800|toll[- ]free|dot com\b|\.com\b|order now|financing|0% apr|sign up today|visit us|in stores|while supplies last|restrictions apply|not available in all|consult your|may cause|tell your doctor|for a limited/gi;
const BROADCAST = /\b(nbc|cbs|abc|cnn|fox news|msnbc|espn|npr|wsvn|nbc ?6|7 ?news|local 10|channel \d+)\b|you'?re watching|breaking news|coming up|stay with us|after the break|back after this|we'?ll be right back|live from|reporting (live )?from|meteorologist|forecast|chance of (rain|storms)|degrees|tonight at \d|good (morning|evening),? (everyone|i'?m)|joining us|our team|investigative|anchor|correspondent|press conference|white house|congress|senator/gi;
const SPORTS = /\b(touchdown|first down|quarterback|kickoff|halftime|free kick|penalty kick|offside|goalkeeper|rebound|three[- ]pointer|inning|home run|power play|stoppage time|var review|golazo)\b/gi;
const SOCIAL = /subscribe|like and follow|follow for more|link in (my |the )?bio|comment below|smash that|don'?t forget to like|part \d\b|stitch|duet/gi;
const NOT_CONVO =
  /not a (real )?conversation|no (real |clear |personal )?conversation|(wasn'?t|was not) (in|part of) (a|any) conversation|rather than (a|having a|participating in a|a direct) conversation|did(n'?t| not)( appear to)? take part|(wasn'?t|was not) (clearly )?participating|no (clear )?(personal )?(conversation|participation) (involving|was captured|or participation)|was(n'?t| not) talking with anyone|passive(ly)? (watching|listening|tv|media|at-home|broadcast)|(was|be|been|appeared to be|consisted (mainly |mostly )?of) (mostly |mainly |a stretch of )?(passive )?background (tv|media|audio|financial media|broadcast|media clips)|(was|were) consuming|appears to (have been|be) (background|listening to|watching)|scrolling (short-form|through)/i;
const PEOPLE_REST =
  "\\b(attended|was at (a|an|the)|appears to have been at|spent time at|was out (in|at|with))\\b|(casual|personal|in-person|brief|informal|social) (conversation|exchange|chat)|exchange with|conversation with|hang ?out|with friends|companions?|live conversation|phone (call|exchange)|on the phone|in-person|talked with|chatted with|met with|interview(ed)? |meeting|call with";
const MEDIA_TERMS =
  /\b(tv|television|show|episode|series|movie|film|documentary|video|videos|youtube|tiktok|reels?|clips?|podcast|broadcast|newscast|news (?:segment|report|broadcast|program|coverage)|anchor|commercials?|advertisements?|ads|livestream|stream(?:ed|ing)?|sitcom|skit|compilation|commentator|commentary|play-by-play|trailer|song|lyrics|audiobook|in the background|background (?:audio|media|content|noise))\b/gi;

// Learned weights (logistic regression), in the order of features() below.
const WEIGHTS = { heard: -2.4921, owner_share: -1.0436, flips: -2.3717, tells: 0.5434, low_pace: -0.0392, quiet: 1.1382, late: -0.7116, bee_not_convo: 2.9573, bee_people: -1.4196, media_words: 2.1178 };
const BIAS = 0.9463;
const HIDE_AT = 0.7;
const REVIEW_AT = 0.3;
const STRETCH_MS = 5 * 60_000;

const escapeRx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const count = (rx: RegExp, s: string) => (s.match(rx) || []).length;
const utterancesOf = (c: Json): Json[] =>
  (c.transcriptions || []).flatMap((t: Json) => t.utterances || []).sort((a: Json, b: Json) => (Number(a.spoken_at) || 0) - (Number(b.spoken_at) || 0));
const wordsIn = (s: string) => (s.match(/\S+/g) || []).length;

export function localHour(ts: number, tz: string): number {
  try {
    return Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(ts)) % 24;
  } catch {
    return new Date(ts).getUTCHours();
  }
}

export interface Signals {
  heard: boolean;
  ownerShare: number;
  flipsPerMin: number;
  tellsPerK: number;
  wpm: number;
  quietShare: number;
  lateNight: boolean;
  beeNotConvo: boolean;
  beePeople: boolean;
  mediaWords: number;
}

export function signals(c: Json, owner: string, tz: string): Signals {
  const utts = utterancesOf(c);
  const isOwner = (u: Json) => u.speaker === owner;
  const text = utts.map((u) => u.text || "").join(" ");
  const words = wordsIn(text) || 1;
  const ownerWords = utts.filter(isOwner).reduce((n, u) => n + wordsIn(u.text || ""), 0);
  const minutes = Math.max((Number(c.end_time) - Number(c.start_time)) / 60000, 0.1);
  let flips = 0;
  let quiet = 0;
  for (let i = 1; i < utts.length; i++) {
    if (isOwner(utts[i]) !== isOwner(utts[i - 1])) flips++;
    if ((Number(utts[i].spoken_at) - Number(utts[i - 1].spoken_at)) / 1000 > 20) quiet++;
  }
  const summary = String(c.summary || "").slice(0, 900);
  const people = new RegExp(`\\b${escapeRx(owner)} (was|had|took part|joined|spent|met|talked|asked|called|briefly)[^.]{0,80}\\b(conversation|exchange|call|chat|discussion|meeting|talk)\\b|${PEOPLE_REST}`, "i");
  const hour = localHour(Number(c.start_time), tz);
  return {
    heard: ownerWords > 0 || utts.some(isOwner),
    ownerShare: ownerWords / words,
    flipsPerMin: flips / minutes,
    tellsPerK: (1000 * (count(AD, text) + count(BROADCAST, text) + count(SPORTS, text) + count(SOCIAL, text))) / words,
    wpm: words / minutes,
    quietShare: quiet / Math.max(utts.length - 1, 1),
    lateNight: hour >= 23 || hour < 6,
    beeNotConvo: NOT_CONVO.test(summary),
    beePeople: people.test(summary),
    mediaWords: count(MEDIA_TERMS, summary),
  };
}

export function probability(s: Signals): number {
  const x = {
    heard: s.heard ? 1 : 0,
    owner_share: s.ownerShare,
    flips: Math.min(s.flipsPerMin, 4),
    tells: Math.log1p(s.tellsPerK),
    low_pace: s.wpm < 40 ? 1 : 0,
    quiet: s.quietShare,
    late: s.lateNight ? 1 : 0,
    bee_not_convo: s.beeNotConvo ? 1 : 0,
    bee_people: s.beePeople ? 1 : 0,
    media_words: Math.min(s.mediaWords, 8) / 8,
  };
  const z = BIAS + (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce((sum, k) => sum + WEIGHTS[k] * x[k], 0);
  return 1 / (1 + Math.exp(-z));
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

export function decide(s: Signals, p: number): { verdict: Verdict; reasons: string[] } {
  const reasons: string[] = [];
  if (s.heard && s.ownerShare >= 0.15) return { verdict: "keep", reasons: [`you spoke ${pct(s.ownerShare)} of the words`] };
  if (s.beeNotConvo) reasons.push("Bee's summary says it wasn't a conversation");
  if (!s.heard) reasons.push("your voice was never heard");
  else reasons.push(`you spoke ${pct(s.ownerShare)} of the words`);
  if (s.mediaWords >= 2) reasons.push(`the summary describes media (${s.mediaWords} terms)`);
  if (s.tellsPerK >= 2) reasons.push("the transcript has ad, news or sports wording");
  if (s.wpm < 40) reasons.push("sparse speech, typical of distant TV");
  if (s.lateNight) reasons.push("recorded late at night");
  let verdict: Verdict = p >= HIDE_AT ? "hide" : p >= REVIEW_AT ? "review" : "keep";
  // You, or other people, were really there: never hidden automatically.
  const capped = (s.heard && s.flipsPerMin >= 1) || (s.heard && !s.beeNotConvo) || (s.beePeople && !s.beeNotConvo);
  if (capped && verdict === "hide") {
    verdict = "review";
    reasons.push(s.beePeople ? "but the summary describes people there with you" : "but you were part of it");
  }
  return { verdict, reasons };
}

export interface Stretch {
  from: number;
  to: number;
  minutes: number;
}

// Background stretches inside a recording that is otherwise kept: 5+ minutes where you never speak, the speech
// is sparse or full of ad/news wording, and Bee's summary says media was playing.
export function backgroundStretches(c: Json, owner: string): Stretch[] {
  const utts = utterancesOf(c);
  if (!utts.some((u) => u.speaker === owner)) return [];
  if (count(MEDIA_TERMS, String(c.summary || "").slice(0, 900)) < 2) return [];
  const out: Stretch[] = [];
  let run: Json[] = [];
  const close = () => {
    if (run.length < 2) return;
    const from = Number(run[0].spoken_at);
    const to = Number(run[run.length - 1].spoken_at);
    if (to - from < STRETCH_MS) return;
    const minutes = (to - from) / 60000;
    const text = run.map((u) => u.text || "").join(" ");
    const tells = count(AD, text) + count(BROADCAST, text) + count(SPORTS, text) + count(SOCIAL, text);
    if (wordsIn(text) / minutes < 40 || tells >= 2) out.push({ from, to, minutes: Math.round(minutes * 10) / 10 });
  };
  for (const u of utts) {
    if (u.speaker === owner) {
      close();
      run = [];
    } else run.push(u);
  }
  close();
  return out;
}

// ---------- Storage and settings ----------

export interface FilterRow {
  id: string;
  ts: number;
  score: number;
  decision: Verdict;
  reasons: string;
  stretches: string;
  override: Verdict | null;
}

export const effective = (r: Pick<FilterRow, "decision" | "override">): Verdict => r.override ?? r.decision;

export async function filterMode(env: Env): Promise<FilterMode> {
  const m = await getKv(env, "filter_mode");
  return m === "off" || m === "hide" ? m : "flag";
}

export async function setFilterMode(env: Env, mode: string): Promise<FilterMode> {
  if (mode !== "off" && mode !== "flag" && mode !== "hide") throw badRequest("mode must be off, flag or hide");
  await setKv(env, "filter_mode", mode);
  return mode;
}

// SQL that leaves out conversations the filter hides. `col` is the conversation id column.
export const HIDDEN_SQL = (col: string) => `${col} NOT IN (SELECT id FROM noise WHERE COALESCE(override, decision) = 'hide')`;

// Whether lists, search and day summaries should drop hidden conversations for this call.
export async function hidingNow(env: Env, includeHidden: any): Promise<boolean> {
  return includeHidden !== true && includeHidden !== "true" && (await filterMode(env)) === "hide";
}

let ownerCache: { name: string; at: number } | null = null;
export async function ownerName(env: Env): Promise<string> {
  if (ownerCache && Date.now() - ownerCache.at < 600_000) return ownerCache.name;
  const saved = await getKv(env, "owner_name");
  const title = saved ? "" : await env.DB.prepare(`SELECT title FROM items WHERE type = 'profile' LIMIT 1`).first<string>("title");
  const name = String(saved || title || "").trim().split(/\s+/)[0] || "";
  ownerCache = { name, at: Date.now() };
  return name;
}

// Bee names only the wearer; when the profile isn't saved yet, take the one named speaker.
function speakerName(c: Json, fallback: string): string {
  if (fallback) return fallback;
  const named = utterancesOf(c).map((u) => u.speaker).find((s) => s && s !== "Unknown");
  return named || "\u0000";
}

const overrideKey = (id: string) => `filter/overrides/${id}.json`;

export async function scoreConversation(env: Env, c: Json, tz: string): Promise<{ verdict: Verdict; score: number } | null> {
  if (c.state && c.state !== "COMPLETED") return null;
  const owner = speakerName(c, await ownerName(env));
  const s = signals(c, owner, tz);
  const p = probability(s);
  const { verdict, reasons } = decide(s, p);
  const stretches = verdict === "hide" ? [] : backgroundStretches(c, owner);
  const id = String(c.id);
  let override: string | null = null;
  const existing = await env.DB.prepare(`SELECT override FROM noise WHERE id = ?`).bind(id).first<{ override: string | null }>();
  if (!existing) override = ((await env.ARCHIVE.get(overrideKey(id)).then((o) => o?.json<Json>()).catch(() => null)) as Json | null)?.verdict ?? null;
  await env.DB.prepare(
    `INSERT INTO noise (id, ts, score, decision, reasons, stretches, override, version, scored_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET ts = excluded.ts, score = excluded.score, decision = excluded.decision, reasons = excluded.reasons,
       stretches = excluded.stretches, version = excluded.version, scored_at = excluded.scored_at`,
  )
    .bind(id, Number(c.start_time) || 0, Math.round(p * 1000) / 1000, verdict, JSON.stringify(reasons), JSON.stringify(stretches), override, FILTER_VERSION, Date.now())
    .run();
  return { verdict, score: p };
}

export async function setOverride(env: Env, id: string, verdict: string): Promise<string> {
  if (verdict !== "keep" && verdict !== "hide" && verdict !== "auto") throw badRequest("verdict must be keep, hide or auto");
  let row = await env.DB.prepare(`SELECT id FROM noise WHERE id = ?`).bind(id).first();
  if (!row) {
    const raw = await loadRaw(env, "conversation", id);
    if (!raw) throw new HttpError(404, `No archived conversation ${id}`);
    await scoreConversation(env, raw, (await getKv(env, "timezone")) || "UTC");
    row = await env.DB.prepare(`SELECT id FROM noise WHERE id = ?`).bind(id).first();
    if (!row) throw badRequest(`Conversation ${id} isn't finished yet`);
  }
  const value = verdict === "auto" ? null : verdict;
  await env.DB.prepare(`UPDATE noise SET override = ? WHERE id = ?`).bind(value, id).run();
  if (value) await env.ARCHIVE.put(overrideKey(id), JSON.stringify({ verdict: value, at: Date.now() }), { httpMetadata: { contentType: "application/json" } });
  else await env.ARCHIVE.delete(overrideKey(id));
  return value ? `Conversation ${id} is now always ${value === "keep" ? "kept" : "hidden"}.` : `Conversation ${id} is back to the filter's own decision.`;
}

export async function filterRow(env: Env, id: string): Promise<FilterRow | null> {
  return env.DB.prepare(`SELECT id, ts, score, decision, reasons, stretches, override FROM noise WHERE id = ?`).bind(id).first<FilterRow>();
}

// A short marker for list rows, or "" when the conversation looks real.
export function marker(r: Pick<FilterRow, "decision" | "override"> | undefined, mode: FilterMode): string {
  if (!r || mode === "off") return "";
  const v = effective(r);
  if (v === "hide") return mode === "hide" ? "hidden by filter: likely TV" : "likely TV or background";
  if (v === "review") return "filter: unsure, maybe TV";
  return "";
}

export async function markers(env: Env, ids: string[]): Promise<Map<string, FilterRow>> {
  if (!ids.length) return new Map();
  const { results } = await env.DB.prepare(`SELECT id, ts, score, decision, reasons, stretches, override FROM noise WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all<FilterRow>();
  return new Map(results.map((r) => [r.id, r]));
}

// Rescore every archived conversation from R2. Resumable with the returned cursor.
export async function rescoreAll(env: Env, budgetMs: number, startAfter?: string): Promise<{ scored: number; done: boolean; cursor: string | null }> {
  const deadline = Date.now() + budgetMs;
  const tz = (await getKv(env, "timezone")) || "UTC";
  let scored = 0;
  let cursor: string | undefined;
  let after = startAfter;
  do {
    const page = await env.ARCHIVE.list({ prefix: "raw/conversations/", cursor, startAfter: cursor ? undefined : after, limit: 100 });
    for (const o of page.objects) {
      if (Date.now() > deadline) return { scored, done: false, cursor: after ?? null };
      const body = await env.ARCHIVE.get(o.key);
      if (body && (await scoreConversation(env, await body.json<Json>(), tz))) scored++;
      after = o.key;
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return { scored, done: true, cursor: null };
}

export async function filterSummary(env: Env, sinceMs: number): Promise<{ hidden: number; hiddenMinutes: number; review: number; kept: number }> {
  const rows = await env.DB.prepare(
    `SELECT COALESCE(n.override, n.decision) AS v, COUNT(*) AS n, SUM(COALESCE(i.minutes, 0)) AS m
     FROM noise n LEFT JOIN items i ON i.type = 'conversation' AND i.id = n.id WHERE n.ts >= ? GROUP BY v`,
  )
    .bind(sinceMs)
    .all<{ v: Verdict; n: number; m: number }>();
  const by = Object.fromEntries(rows.results.map((r) => [r.v, r]));
  return { hidden: by.hide?.n ?? 0, hiddenMinutes: Math.round(by.hide?.m ?? 0), review: by.review?.n ?? 0, kept: by.keep?.n ?? 0 };
}
