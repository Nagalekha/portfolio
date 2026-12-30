/**
 * "Live proof", fetched at build time: latest public GitHub push, latest merged PR
 * and newest Substack post. The site rebuilds daily (see .github/workflows/deploy.yml),
 * so these stay fresh for free. Every part is optional: if a fetch fails, it's hidden.
 */
import { site, writing } from './content';

export type Live = {
  push?: { repo: string; url: string; message: string; at: string };
  pr?: { title: string; repo: string; url: string; at: string };
  post?: { title: string; url: string; at: string };
};

const TIMEOUT = 6000;

async function get(url: string, headers: Record<string, string> = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'portfolio-build', ...headers }, signal: ctl.signal });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res;
  } finally {
    clearTimeout(t);
  }
}

const decode = (s: string) =>
  s
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .trim();

async function github(): Promise<Pick<Live, 'push' | 'pr'>> {
  const gh: Record<string, string> = { accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) gh.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const out: Pick<Live, 'push' | 'pr'> = {};
  try {
    const events = (await (await get(`https://api.github.com/users/${site.github}/events/public?per_page=100`, gh)).json()) as any[];
    const pushes = events.filter((e) => e.type === 'PushEvent' && e.payload?.commits?.length);
    // Prefer real work over updates to this portfolio itself.
    const p = pushes.find((e) => !/\/portfolio$/i.test(e.repo.name)) || pushes[0];
    if (p) {
      const msg = String(p.payload.commits.at(-1).message).split('\n')[0];
      out.push = { repo: p.repo.name, url: `https://github.com/${p.repo.name}`, message: msg.slice(0, 80), at: p.created_at };
    }
  } catch (e) {
    console.warn('[live] GitHub events unavailable:', (e as Error).message);
  }
  try {
    // Same accounts as the open-source section (two GitHub handles).
    const q = encodeURIComponent('author:Nagalekha author:NagalekhaRamesh is:pr is:merged -user:Nagalekha -user:NagalekhaRamesh');
    const res = (await (await get(`https://api.github.com/search/issues?q=${q}&sort=updated&order=desc&per_page=1`, gh)).json()) as any;
    const it = res.items?.[0];
    if (it) {
      out.pr = {
        title: it.title,
        repo: String(it.repository_url).split('/').slice(-2).join('/'),
        url: it.html_url,
        at: it.pull_request?.merged_at || it.closed_at,
      };
    }
  } catch (e) {
    console.warn('[live] GitHub PR search unavailable:', (e as Error).message);
  }
  return out;
}

async function substack(): Promise<Pick<Live, 'post'>> {
  try {
    const xml = await (await get(site.substackFeed)).text();
    const item = xml.match(/<item>([\s\S]*?)<\/item>/)?.[1];
    if (!item) return {};
    const tag = (n: string) => decode(item.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`))?.[1] || '');
    const at = new Date(tag('pubDate'));
    return { post: { title: tag('title'), url: tag('link'), at: isNaN(+at) ? '' : at.toISOString() } };
  } catch (e) {
    // Substack often refuses cloud build servers. Fall back to the newest post listed in content.ts.
    console.warn('[live] Substack feed unavailable, using content.ts:', (e as Error).message);
    const p = writing.posts[0];
    return p ? { post: { title: p.title, url: p.href, at: '' } } : {};
  }
}

async function load(): Promise<Live> {
  // For local testing without network: LIVE_FIXTURE=path/to/live.json
  if (process.env.LIVE_FIXTURE) {
    const fs = await import('node:fs');
    return JSON.parse(fs.readFileSync(process.env.LIVE_FIXTURE, 'utf8'));
  }
  if (process.env.LIVE_OFF) return {};
  const [g, s] = await Promise.all([github(), substack()]);
  return { ...g, ...s };
}

export const live: Live = await load();
