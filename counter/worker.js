/**
 * Visitor counter and private lead analytics for the portfolio.
 * Runs on Cloudflare Workers (free plan) with a D1 database.
 *
 * What is stored, per visit: an anonymous random visitor id (made in the browser), country,
 * region and city, the network's organisation name (e.g. "Stripe, Inc." or "Comcast"), how
 * they arrived (referrer, ?for= / ?role= from tailored links), device, time on page, sections
 * read and actions taken (résumé, email, fit check score, …).
 * What is never stored: IP addresses, user agents, cookies, or anything typed into the page.
 *
 * Public:
 *   POST /t/start   a visit began          (text/plain JSON, sent with fetch)
 *   POST /t/ping    activity since start   (text/plain JSON, sent with sendBeacon)
 *   GET  /stats     public country board   { total, countries: [{ c, n }] }
 * Private (Authorization: Bearer ADMIN_KEY):
 *   GET  /admin/sessions?days=30
 */
const ALLOWED = ['https://nagalekha.github.io', 'http://localhost:4321', 'http://localhost:4322'];
const TOP = 15;
const KEEP_DAYS = 365;

let ready = false;
async function setup(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS visits (country TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS visitors (id TEXT PRIMARY KEY, first INTEGER, last INTEGER, n INTEGER)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY, visitor TEXT, started INTEGER, last INTEGER,
      country TEXT, region TEXT, city TEXT, org TEXT, asn INTEGER,
      ref TEXT, for_co TEXT, role TEXT, utm TEXT, path TEXT,
      device TEXT, lang TEXT, tz TEXT, duration INTEGER DEFAULT 0, scroll INTEGER DEFAULT 0,
      sections TEXT DEFAULT '[]', events TEXT DEFAULT '[]')`),
    db.prepare('CREATE INDEX IF NOT EXISTS sessions_started ON sessions (started)'),
    db.prepare('CREATE INDEX IF NOT EXISTS sessions_visitor ON sessions (visitor)'),
  ]);
  ready = true;
}

const str = (v, max = 120) => (typeof v === 'string' ? v.slice(0, max) : '');
const int = (v, max) => (Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.round(+v))) : 0);
const id = (v) => (typeof v === 'string' && /^[\w-]{8,40}$/.test(v) ? v : '');

async function stats(db) {
  const { results } = await db.prepare('SELECT country AS c, n FROM visits ORDER BY n DESC').all();
  return { total: results.reduce((s, r) => s + r.n, 0), countries: results.slice(0, TOP) };
}

async function start(req, env, body) {
  const sid = id(body.sid);
  const vid = id(body.vid);
  if (!sid || !vid) return { ok: false };
  const cf = req.cf || {};
  const country = /^[A-Z]{2}$/.test(cf.country || '') ? cf.country : 'XX';
  const now = Date.now();
  const known = await env.DB.prepare('SELECT n FROM visitors WHERE id = ?').bind(vid).first();
  const stmts = [];
  if (!known) {
    // The public board counts each browser once.
    stmts.push(env.DB.prepare('INSERT INTO visitors (id, first, last, n) VALUES (?, ?, ?, 1)').bind(vid, now, now));
    stmts.push(
      env.DB.prepare('INSERT INTO visits (country, n) VALUES (?, 1) ON CONFLICT(country) DO UPDATE SET n = n + 1').bind(country),
    );
  } else {
    stmts.push(env.DB.prepare('UPDATE visitors SET last = ?, n = n + 1 WHERE id = ?').bind(now, vid));
  }
  // Visitors with Do Not Track / Global Privacy Control are only counted, not logged.
  if (!body.dnt) {
    stmts.push(
      env.DB.prepare(
        `INSERT OR IGNORE INTO sessions (id, visitor, started, last, country, region, city, org, asn, ref, for_co, role, utm, path, device, lang, tz)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        sid, vid, now, now, country, str(cf.region, 60), str(cf.city, 60), str(cf.asOrganization, 100), int(cf.asn, 1e7),
        str(body.ref, 200), str(body.for, 40), str(body.role, 20), str(body.utm, 80), str(body.path, 200),
        str(body.device, 10), str(body.lang, 20), str(body.tz, 40),
      ),
    );
  }
  // Housekeeping now and then: drop old visit logs.
  if (Math.random() < 0.02) stmts.push(env.DB.prepare('DELETE FROM sessions WHERE started < ?').bind(now - KEEP_DAYS * 864e5));
  await env.DB.batch(stmts);
  return { ok: true, returning: !!known };
}

async function ping(env, body) {
  const sid = id(body.sid);
  if (!sid) return;
  const sections = Array.isArray(body.sections) ? body.sections.slice(0, 30).map((s) => str(s, 30)) : [];
  const events = Array.isArray(body.events)
    ? body.events.slice(0, 150).map((e) => ({ t: int(e.t, 864e5), n: str(e.n, 30), d: str(e.d, 120) }))
    : [];
  await env.DB.prepare(
    'UPDATE sessions SET last = ?, duration = MAX(duration, ?), scroll = MAX(scroll, ?), sections = ?, events = ? WHERE id = ?',
  )
    .bind(Date.now(), int(body.duration, 864e2), int(body.scroll, 100), JSON.stringify(sections), JSON.stringify(events), sid)
    .run();
}

async function notify(env, s) {
  // Optional: set NOTIFY_URL (a Discord webhook or an ntfy.sh topic) to get pinged about tailored-link opens.
  if (!env.NOTIFY_URL || !s.for) return;
  const msg = `Portfolio opened from your ${s.for} link${s.role ? ` (${s.role})` : ''}`;
  const discord = env.NOTIFY_URL.includes('discord.com');
  await fetch(env.NOTIFY_URL, {
    method: 'POST',
    headers: { 'content-type': discord ? 'application/json' : 'text/plain' },
    body: discord ? JSON.stringify({ content: msg }) : msg,
  }).catch(() => {});
}

function cors(origin) {
  return {
    'access-control-allow-origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin') || '';
    const headers = { ...cors(origin), 'content-type': 'application/json' };
    const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { ...headers, ...extra } });

    if (request.method === 'OPTIONS') return new Response(null, { headers });
    await setup(env.DB);

    if (request.method === 'POST' && url.pathname.startsWith('/t/')) {
      // Only accept visits made from the portfolio itself.
      if (!ALLOWED.includes(origin)) return json({ error: 'origin' }, 403);
      let body;
      try {
        body = JSON.parse((await request.text()).slice(0, 20000));
      } catch {
        return json({ error: 'body' }, 400);
      }
      if (url.pathname === '/t/start') {
        const r = await start(request, env, body);
        if (r.ok && !body.dnt) ctx.waitUntil(notify(env, body));
        return json(r, 200, { 'cache-control': 'no-store' });
      }
      if (url.pathname === '/t/ping') {
        await ping(env, body);
        return json({ ok: true });
      }
    }

    if (request.method === 'GET' && url.pathname === '/stats') {
      return json(await stats(env.DB), 200, { 'cache-control': 'public, max-age=300' });
    }

    if (request.method === 'GET' && url.pathname === '/admin/sessions') {
      const auth = request.headers.get('authorization') || '';
      if (!env.ADMIN_KEY || auth !== `Bearer ${env.ADMIN_KEY}`) return json({ error: 'unauthorized' }, 401);
      const days = int(url.searchParams.get('days') || 30, KEEP_DAYS) || 30;
      const since = Date.now() - days * 864e5;
      const [{ results: sessions }, { results: visitors }, board] = await Promise.all([
        env.DB.prepare('SELECT * FROM sessions WHERE started >= ? ORDER BY started DESC LIMIT 5000').bind(since).all(),
        env.DB.prepare('SELECT id, first, last, n FROM visitors WHERE last >= ?').bind(since).all(),
        stats(env.DB),
      ]);
      for (const s of sessions) {
        s.sections = JSON.parse(s.sections || '[]');
        s.events = JSON.parse(s.events || '[]');
      }
      return json({ sessions, visitors, board, days }, 200, { 'cache-control': 'no-store' });
    }

    return json({ error: 'not found' }, 404);
  },
};
