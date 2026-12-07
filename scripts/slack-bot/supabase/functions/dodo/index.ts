// Slack `/dodo` 명령 — 항상 켜진 무료 서버(TRACER Supabase Edge Function). AI 없음, 전부 읽기 전용.
//   /dodo 상태 | 처리할 일 | 사이트 | 보드 | 도움말
// 규칙: wiki/_규칙/개인정보 처리 규칙.md — 내 계정·DM에서만, 숫자·상태만(회원 정보 없음), 기록은 본문 없이.
// 비밀값(Supabase Secrets): SLACK_SIGNING_SECRET, SLACK_OWNER_ID, MRK_OPS_DSN(ops_reader, 읽기 전용), HC_API_KEY_RO(Healthchecks 읽기 전용)
// 배포: supabase functions deploy dodo --no-verify-jwt --project-ref <TRACER>  (Slack이 부르므로 JWT 검사 끔, 대신 Slack 서명 검사)
import postgres from "npm:postgres@3.4.5";

const ADMIN_URL = "https://midnightrunkorea.vercel.app/admin.html";
const SITES: [string, string][] = [
  ["Midnight Run Korea", "https://midnightrunkorea.vercel.app/"],
  ["TRACER", "https://tracer-eosin.vercel.app/api/health"],
];
const BOARD_RAW = "https://raw.githubusercontent.com/DODO-YONG/Obsidian/main/wiki/%EA%B0%9C%EB%B0%9C%20%EB%B3%B4%EB%93%9C.md";
const GH_RUNS = "https://api.github.com/repos/DODO-YONG/Obsidian/actions/runs?per_page=30";
const env = (k: string) => Deno.env.get(k) ?? "";

async function verify(req: Request, body: string): Promise<boolean> {
  const ts = req.headers.get("x-slack-request-timestamp") ?? "";
  const sig = req.headers.get("x-slack-signature") ?? "";
  if (!ts || !sig || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env("SLACK_SIGNING_SECRET")),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`v0:${ts}:${body}`)));
  const hex = "v0=" + [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

const reply = (text: string) =>
  new Response(JSON.stringify({ response_type: "ephemeral", text }), { headers: { "Content-Type": "application/json" } });

async function post(url: string, text: string) {
  await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ response_type: "ephemeral", replace_original: true, text }) });
}

async function timed(url: string, init: RequestInit = {}, ms = 15000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...init, signal: c.signal }); } finally { clearTimeout(t); }
}

// ---- 명령들 -------------------------------------------------------------
async function sites(): Promise<string> {
  const rows = await Promise.all(SITES.map(async ([n, u]) => {
    try { const r = await timed(u, { headers: { "User-Agent": "dodo-slack" } }); return `${r.ok ? "🟢" : "🔴"} ${n} — HTTP ${r.status}`; }
    catch (e) { return `🔴 ${n} — 안 열림 (${(e as Error).name})`; }
  }));
  return "*🌐 사이트*\n" + rows.join("\n");
}

async function todo(): Promise<string> {
  const sql = postgres(env("MRK_OPS_DSN"), { max: 1, connect_timeout: 10, idle_timeout: 2, prepare: false });
  try {
    const [{ r }] = await sql`select ops.todo_today() as r`;
    const mp = r.members_pending ?? [], cn = r.corrections_new ?? [];
    const fb = Object.values(r.feedback_new ?? {}).reduce((a: number, b) => a + Number(b), 0);
    const oldest = (xs: { waiting_hours?: number }[]) => Math.max(0, ...xs.map((x) => x.waiting_hours ?? 0));
    const w = (h: number) => (h >= 48 ? `${Math.floor(h / 24)}일` : `${h}시간`);
    const urgent = [
      mp.length && `• 가입 승인 대기 *${mp.length}* (가장 오래 ${w(oldest(mp))})`,
      r.board_reports_open && `• 게시판 신고(미처리) *${r.board_reports_open}*`,
      r.reports_last_7d && `• 리뷰 신고(최근 7일) *${r.reports_last_7d}*`,
      cn.length && `• 학원 정정 요청 *${cn.length}* (가장 오래 ${w(oldest(cn))})`,
    ].filter(Boolean);
    const rest = [
      fb && `• 건의사항 ${fb}`, r.search_misses_new && `• 검색 실패어 ${r.search_misses_new}`,
      r.aliases_pending && `• 별칭 검수 ${r.aliases_pending}`, r.external_candidates_open && `• 외부 자료 검수 ${r.external_candidates_open}`,
      r.board_unseen?.posts && `• 안 본 게시판 글 ${r.board_unseen.posts}`, r.board_unseen?.comments && `• 안 본 게시판 댓글 ${r.board_unseen.comments}`,
    ].filter(Boolean);
    const n = r.new_last_24h ?? {};
    return [`*🛠️ Midnight Run 처리할 일 ${urgent.length ? "" : "— 먼저 볼 것 없음"}*`, ...urgent,
      ...(rest.length ? ["_틈날 때_", ...rest] : []),
      `최근 24시간: 리뷰 ${n.reviews ?? 0} · 면접 후기 ${n.interviews ?? 0} · 가입 ${n.signups ?? 0}`,
      `<${ADMIN_URL}|관리자 화면 열기>`].join("\n");
  } finally { await sql.end({ timeout: 2 }); }
}

async function status(): Promise<string> {
  const out: string[] = ["*🩺 자동 작업 상태*"];
  try {
    const r = await timed("https://healthchecks.io/api/v3/checks/", { headers: { "X-Api-Key": env("HC_API_KEY_RO") } });
    const { checks } = await r.json();
    const icon: Record<string, string> = { up: "🟢", down: "🔴", grace: "🟡", started: "🔵", new: "⚪", paused: "⏸️" };
    out.push("_Mac 예약 작업 (Healthchecks)_");
    for (const c of checks.filter((c: { status: string }) => c.status !== "new"))
      out.push(`${icon[c.status] ?? "•"} ${c.name} — ${c.status}${c.last_ping ? `, 마지막 ${kst(c.last_ping)}` : ""}`);
  } catch (e) { out.push(`(Healthchecks 읽기 실패: ${(e as Error).name})`); }
  try {
    const r = await timed(GH_RUNS, { headers: { "User-Agent": "dodo-slack", Accept: "application/vnd.github+json" } });
    const { workflow_runs } = await r.json();
    const seen = new Set<string>();
    out.push("_GitHub 자동 작업 (볼트, 최근 1번씩)_");
    for (const w of workflow_runs) {
      if (seen.has(w.name) || w.name === "pages-build-deployment") continue;
      seen.add(w.name);
      const ok = w.status !== "completed" ? "🔵 진행 중" : w.conclusion === "success" ? "🟢" : w.conclusion === "skipped" ? "⚪" : `🔴 ${w.conclusion}`;
      out.push(`${ok} ${w.name} — ${kst(w.created_at)}`);
    }
  } catch (e) { out.push(`(GitHub 읽기 실패: ${(e as Error).name})`); }
  out.push("_Midnight Run 저장소의 시험은 비공개라 여기선 안 보여요_");
  return out.join("\n");
}

async function board(): Promise<string> {
  const md = await (await timed(BOARD_RAW)).text();
  const sec = (h: string) => (md.split(h)[1] ?? "").split("\n## ")[0];
  const items = (s: string, n: number) => s.split("\n").filter((l) => /^- \[ \]/.test(l)).slice(0, n)
    .map((l) => "• " + l.replace(/^- \[ \]\s*/, "").replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, "$1").replace(/\*\*/g, "*").slice(0, 160));
  const now = items(sec("## ▶ 지금"), 5), next = items(sec("## ⏭ 다음"), 5);
  return ["*📋 개발 보드*", "_지금_", ...(now.length ? now : ["• (없음)"]), "_다음 (위에서 5개)_", ...next].join("\n");
}

const kst = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(5, 16).replace("T", " ");

const HELP = "*/dodo 명령* (항상 켜져 있어요, AI 없음)\n• `/dodo 상태` — 자동 작업이 잘 돌았는지\n• `/dodo 처리할 일` — Midnight Run 관리자 대기 건수\n• `/dodo 사이트` — 사이트가 열리는지\n• `/dodo 보드` — 개발 보드 지금·다음\n자유 질문은 `/ask` (Mac이 켜져 있을 때)";

function pick(text: string): (() => Promise<string>) | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, "");
  if (/^(상태|status)/.test(t)) return status;
  if (/^(처리할일|할일|todo|관리)/.test(t)) return todo;
  if (/^(사이트|site)/.test(t)) return sites;
  if (/^(보드|board)/.test(t)) return board;
  return null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const body = await req.text();
  if (!(await verify(req, body))) return new Response("bad signature", { status: 401 });
  const f = new URLSearchParams(body);
  const user = f.get("user_id") ?? "", channel = f.get("channel_id") ?? "", text = f.get("text") ?? "";
  const url = f.get("response_url") ?? "";
  const fn = pick(text);
  console.log(JSON.stringify({ cmd: fn?.name ?? "help", owner: user === env("SLACK_OWNER_ID"), dm: channel.startsWith("D") })); // 본문 없이
  if (user !== env("SLACK_OWNER_ID")) return reply("이 명령은 운영자만 쓸 수 있어요.");
  if (!channel.startsWith("D")) return reply("DM에서만 답해요. 나와의 DM(MJ)이나 봇 DM에서 다시 입력해 주세요.");
  if (!fn) return reply(HELP);
  // @ts-ignore EdgeRuntime는 Supabase 런타임 전역 — 3초 안에 먼저 답하고 결과는 뒤에 보낸다
  EdgeRuntime.waitUntil((async () => {
    try { await post(url, await fn()); }
    catch (e) { await post(url, `⚠️ 실패했어요: ${(e as Error).message.slice(0, 120)}`); }
  })());
  return reply("확인 중…");
});
