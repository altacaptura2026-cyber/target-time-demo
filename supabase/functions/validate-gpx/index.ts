import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// Valida um GPX de corrida: grava melhores esforços (5K, 10K, 21K), parciais por km e tempos em percursos oficiais.
// O trajeto (pontos de GPS) não é guardado: só o resumo.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const CATS = [{ id: "5k", m: 5000 }, { id: "10k", m: 10000 }, { id: "21k", m: 21097 }];
const MIN_PACE = 150; // s/km
const MAX_SPEED = 7.0; // m/s sustentado 30 s
const NEAR = 35; // metros para considerar que passou por um ponto do percurso

function hav(a: number[], b: number[]) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const fmt = (s: number) => { const h = Math.floor(s / 3600), mi = Math.floor((s % 3600) / 60), se = s % 60; return (h ? h + ":" + String(mi).padStart(2, "0") : mi) + ":" + String(se).padStart(2, "0"); };

type Pt = { p: number[]; t: number; e: number | null };
function matchRoute(trk: Pt[], ref: number[][]): number | null {
  if (ref.length < 2) return null;
  const start = ref[0], end = ref[ref.length - 1];
  const step = Math.max(1, Math.floor(ref.length / 10));
  const cps: number[][] = [];
  for (let k = step; k < ref.length - 1; k += step) cps.push(ref[k]);
  let best: number | null = null;
  // Cada passagem pela largada (trecho seguido dentro do raio) larga uma vez só, perto do ponto mais próximo dela.
  // Antes qualquer ponto dentro do raio servia, e o relógio começava até 35 m depois da largada.
  const starts: number[] = [];
  for (let i = 0; i < trk.length; i++) {
    if (hav(trk[i].p, start) > NEAR) continue;
    const from = i; let bd = hav(trk[i].p, start);
    while (i + 1 < trk.length && hav(trk[i + 1].p, start) <= NEAR) { i++; bd = Math.min(bd, hav(trk[i].p, start)); }
    // quem fica parado na largada só começa a contar quando sai: vale o último ponto a até 5 m do mais próximo
    let bi = from; for (let k = from; k <= i; k++) if (hav(trk[k].p, start) <= bd + 5) bi = k;
    starts.push(bi);
  }
  for (const i of starts) {
    let j = i, ok = true;
    for (const cp of cps) {
      while (j < trk.length && hav(trk[j].p, cp) > NEAR) j++;
      if (j >= trk.length) { ok = false; break; }
    }
    if (!ok) continue;
    while (j < trk.length && hav(trk[j].p, end) > NEAR) j++;
    if (j >= trk.length) continue;
    while (j + 1 < trk.length && hav(trk[j + 1].p, end) < hav(trk[j].p, end)) j++;
    const t = trk[j].t - trk[i].t;
    if (t > 0 && (best === null || t < best)) best = t;
  }
  return best;
}
// instante (s) em que a distância acumulada passa de d metros
function timeAt(ok: Pt[], cum: number[], d: number, from = 0) {
  let j = from;
  while (j < cum.length && cum[j] < d) j++;
  if (j >= cum.length) return { t: NaN, j };
  if (j === 0) return { t: ok[0].t, j };
  const seg = cum[j] - cum[j - 1] || 1, f = (d - cum[j - 1]) / seg;
  return { t: ok[j - 1].t + (ok[j].t - ok[j - 1].t) * f, j };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  const auth = req.headers.get("Authorization") ?? "";
  const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: u, error: ue } = await userClient.auth.getUser();
  if (ue || !u?.user) return json({ error: "Faça login novamente." }, 401);
  const uid = u.user.id;

  let gpx = "";
  try { gpx = (await req.json()).gpx ?? ""; } catch { return json({ error: "Arquivo inválido." }, 400); }
  if (gpx.length < 200 || gpx.length > 15_000_000) return json({ error: "Arquivo GPX vazio ou grande demais." }, 400);

  const pts: Pt[] = [];
  const reA = /<trkpt[^>]*?lat="([-\d.]+)"[^>]*?lon="([-\d.]+)"[^>]*>([\s\S]*?)<\/trkpt>/g;
  const reB = /<trkpt[^>]*?lon="([-\d.]+)"[^>]*?lat="([-\d.]+)"[^>]*>([\s\S]*?)<\/trkpt>/g;
  const ele = (s: string) => { const e = /<ele>([^<]+)<\/ele>/.exec(s); return e && Number.isFinite(+e[1]) ? +e[1] : null; };
  let m: RegExpExecArray | null;
  while ((m = reA.exec(gpx))) { const tm = /<time>([^<]+)<\/time>/.exec(m[3]); if (tm) pts.push({ p: [+m[1], +m[2]], t: Date.parse(tm[1]) / 1000, e: ele(m[3]) }); }
  if (!pts.length) while ((m = reB.exec(gpx))) { const tm = /<time>([^<]+)<\/time>/.exec(m[3]); if (tm) pts.push({ p: [+m[2], +m[1]], t: Date.parse(tm[1]) / 1000, e: ele(m[3]) }); }
  const ok = pts.filter((x) => Number.isFinite(x.t) && Number.isFinite(x.p[0]) && Number.isFinite(x.p[1])).sort((a, b) => a.t - b.t);
  if (ok.length < 30) return json({ error: "O arquivo não tem pontos de GPS com horário suficientes. Exporte o treino como GPX do app do relógio." }, 422);
  if (/<type>\s*(cycling|biking|ride|bike)/i.test(gpx)) return json({ error: "Esse arquivo é de pedal, não de corrida." }, 422);

  const cum = [0];
  let gapFlag = false;
  for (let i = 1; i < ok.length; i++) {
    const d = hav(ok[i - 1].p, ok[i].p), dt = ok[i].t - ok[i - 1].t;
    if (dt > 120 && d > 300) gapFlag = true;
    cum.push(cum[i - 1] + d);
  }
  const total = cum[cum.length - 1], dur = ok[ok.length - 1].t - ok[0].t;
  const checks: { name: string; ok: boolean }[] = [];
  checks.push({ name: "GPS contínuo, sem saltos", ok: !gapFlag });
  let maxV = 0;
  for (let i = 0, j = 0; i < ok.length; i++) {
    while (j < ok.length && ok[j].t - ok[i].t < 30) j++;
    if (j >= ok.length) break;
    const v = (cum[j] - cum[i]) / (ok[j].t - ok[i].t);
    if (v > maxV) maxV = v;
  }
  checks.push({ name: "Velocidade humana (sem veículo)", ok: maxV <= MAX_SPEED });
  const ageDays = (Date.now() / 1000 - ok[0].t) / 86400;
  checks.push({ name: "Treino dos últimos 60 dias", ok: ageDays <= 60 && ageDays > -1 });
  const hash = await sha(ok.map((x) => x.t + "," + x.p[0].toFixed(5) + "," + x.p[1].toFixed(5)).join(";"));
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const [{ data: dup }, { data: dupR }] = await Promise.all([
    admin.from("results").select("id").eq("evidence->>hash", hash).limit(1),
    admin.from("route_results").select("id").eq("evidence_hash", hash).limit(1),
  ]);
  checks.push({ name: "Arquivo ainda não enviado", ok: !dup?.length && !dupR?.length });

  // Parciais por km (segundos de cada km) e subida acumulada
  const splits: number[] = [];
  let prev = ok[0].t, from = 0;
  for (let k = 1; k * 1000 <= total; k++) { const r = timeAt(ok, cum, k * 1000, from); if (!Number.isFinite(r.t)) break; splits.push(Math.round(r.t - prev)); prev = r.t; from = r.j; }
  const lastM = Math.round(total - splits.length * 1000), lastS = Math.round(ok[ok.length - 1].t - prev);
  const es = ok.map((x) => x.e).filter((x): x is number => x !== null);
  let elev = 0;
  if (es.length > 10) { const sm = es.map((_, i) => { const w = es.slice(Math.max(0, i - 3), i + 4); return w.reduce((a, b) => a + b, 0) / w.length; }); for (let i = 1; i < sm.length; i++) if (sm[i] > sm[i - 1]) elev += sm[i] - sm[i - 1]; }

  const summary = { distance_m: Math.round(total), duration_s: Math.round(dur), max_speed_ms: +maxV.toFixed(2), points: ok.length, start: new Date(ok[0].t * 1000).toISOString(), elev_m: Math.round(elev), splits, last_m: lastM, last_s: lastS };
  if (checks.some((c) => !c.ok)) return json({ approved: false, checks, summary });

  const efforts: { category: string; time_s: number; offset_m: number }[] = [];
  for (const c of CATS) {
    if (total < c.m) continue;
    let best = Infinity, bestI = 0;
    for (let i = 0, j = 0; i < ok.length; i++) {
      while (j < ok.length && cum[j] - cum[i] < c.m) j++;
      if (j >= ok.length) break;
      const over = cum[j] - cum[i] - c.m, segD = cum[j] - cum[j - 1] || 1;
      const tj = ok[j].t - (ok[j].t - ok[j - 1].t) * (over / segD);
      if (tj - ok[i].t < best) { best = tj - ok[i].t; bestI = i; }
    }
    if (Number.isFinite(best)) efforts.push({ category: c.id, time_s: Math.round(best), offset_m: Math.round(cum[bestI]) });
  }
  const { data: routes } = await admin.from("routes").select("id, name, distance_m, ref_points").eq("active", true);
  const routeHits: { route_id: string; name: string; time_s: number }[] = [];
  for (const r of routes ?? []) {
    const t = matchRoute(ok, r.ref_points as number[][]);
    if (t !== null && t / (r.distance_m / 1000) >= MIN_PACE) routeHits.push({ route_id: r.id, name: r.name, time_s: Math.round(t) });
  }
  if (!efforts.length && !routeHits.length) return json({ approved: false, checks: [...checks, { name: "Pelo menos 5 km ou um percurso oficial completo", ok: false }], summary });
  const paceOk = efforts.every((e) => e.time_s / (CATS.find((c) => c.id === e.category)!.m / 1000) >= MIN_PACE);
  checks.push({ name: "Ritmo dentro do limite humano", ok: paceOk });
  if (!paceOk) return json({ approved: false, checks, summary });

  let ins: { id: string; category: string; time_s: number }[] = [];
  if (efforts.length) {
    const { data, error } = await admin.from("results").insert(efforts.map((e) => ({
      user_id: uid, category: e.category, time_s: e.time_s, level: "validado", status: "aprovado", source: "gps",
      distance_m: Math.round(total), validated_at: new Date().toISOString(), evidence: { ...summary, hash, checks, offset_m: e.offset_m },
    }))).select("id, category, time_s");
    if (error) return json({ error: "Não foi possível salvar: " + error.message }, 500);
    ins = data ?? [];
  }
  const notes: { user_id: string; kind: string; body: string }[] = [];
  const labels: Record<string, string> = { "5k": "5K", "10k": "10K", "21k": "Meia maratona" };
  for (const r of ins) notes.push({ user_id: uid, kind: "up", body: "Corrida validada pelo GPS: " + labels[r.category] + " em " + fmt(r.time_s) + "." });
  const routeOut: { route_id: string; name: string; time_s: number; position: number; king: boolean; dethroned?: string }[] = [];
  for (const h of routeHits) {
    const { data: before } = await admin.from("route_leaderboard").select("user_id, time_s, name").eq("route_id", h.route_id).order("time_s").limit(1);
    await admin.from("route_results").insert({ route_id: h.route_id, user_id: uid, time_s: h.time_s, evidence_hash: hash });
    const { count } = await admin.from("route_leaderboard").select("user_id", { count: "exact", head: true }).eq("route_id", h.route_id).lt("time_s", h.time_s);
    const position = (count ?? 0) + 1, prevKing = before?.[0];
    const king = position === 1 && (!prevKing || prevKing.user_id === uid || h.time_s < prevKing.time_s);
    routeOut.push({ ...h, position, king, dethroned: king && prevKing && prevKing.user_id !== uid ? prevKing.name : undefined });
    notes.push({ user_id: uid, kind: "up", body: king ? "Você é o novo Rei do percurso " + h.name + " com " + fmt(h.time_s) + "!" : "Seu tempo no percurso " + h.name + ": " + fmt(h.time_s) + " (#" + position + ")." });
    if (king && prevKing && prevKing.user_id !== uid) notes.push({ user_id: prevKing.user_id, kind: "down", body: "Você perdeu a coroa do percurso " + h.name + ". Bora retomar?" });
  }
  if (notes.length) await admin.from("notifications").insert(notes);
  await admin.rpc("mark_challenges", { uid });
  return json({ approved: true, checks, summary, results: ins, routes: routeOut });
});

