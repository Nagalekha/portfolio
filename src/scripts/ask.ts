/**
 * "Ask my AI": answers questions about me from the site's own content, with sources.
 * Offline mode (default): BM25 retrieval plus sentence extraction, all in the browser.
 * AI mode: if PUBLIC_ASK_ENDPOINT is set at build time, questions go to the
 * Cloudflare Worker in /worker, which asks Claude to answer from the same knowledge base.
 */
import { Index, tokenize, esc } from './retrieve';
import { unlock } from './play';

type Chunk = { id: number; title: string; href: string; text: string; kind: string };
type Source = { n: number; title: string; href: string };
type Turn = { role: 'user' | 'assistant'; content: string };

const ENDPOINT = (import.meta.env.PUBLIC_ASK_ENDPOINT as string | undefined) || '';

export function initAsk(root: HTMLElement) {
  const chunks = JSON.parse(root.dataset.askData!) as Chunk[];
  const index = new Index(chunks, (c) => `${c.title} ${c.title} ${c.text}`);
  const panel = root.querySelector<HTMLElement>('[data-ask-panel]')!;
  const fab = root.querySelector<HTMLButtonElement>('[data-ask-fab]')!;
  const log = root.querySelector<HTMLElement>('[data-ask-log]')!;
  const form = root.querySelector<HTMLFormElement>('[data-ask-form]')!;
  const input = root.querySelector<HTMLInputElement>('[data-ask-input]')!;
  const mode = root.querySelector<HTMLElement>('[data-ask-mode]')!;
  const history: Turn[] = [];
  let busy = false;

  mode.textContent = ENDPOINT ? 'AI · answers cite this site' : 'Answers from this site, with sources';

  const open = (q?: string) => {
    panel.hidden = false;
    root.classList.add('open');
    fab.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => panel.classList.add('in'));
    if (q) ask(q);
    else setTimeout(() => input.focus(), 60);
  };
  const close = () => {
    panel.classList.remove('in');
    root.classList.remove('open');
    fab.setAttribute('aria-expanded', 'false');
    setTimeout(() => (panel.hidden = true), 220);
    fab.focus();
  };
  fab.addEventListener('click', () => (panel.hidden ? open() : close()));
  root.querySelector('[data-ask-close]')!.addEventListener('click', close);
  panel.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  document.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-ask-open]');
    if (!t) return;
    e.preventDefault();
    open(t.dataset.askOpen || undefined);
  });
  document.addEventListener('ask:open', ((e: CustomEvent) => open(e.detail)) as EventListener);
  root.querySelectorAll<HTMLButtonElement>('[data-ask-q]').forEach((b) => b.addEventListener('click', () => ask(b.dataset.askQ!)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) ask(q);
  });

  function bubble(role: 'user' | 'bot', html: string) {
    const el = document.createElement('div');
    el.className = `msg ${role}`;
    el.innerHTML = html;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function renderAnswer(text: string, sources: Source[]) {
    const body = esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\[(\d+)\]/g, (m, n) => {
        const s = sources.find((x) => x.n === +n);
        return s ? `<a class="cite" href="${esc(s.href)}" title="${esc(s.title)}"${s.href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${n}</a>` : '';
      })
      .split(/\n{2,}/)
      .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
      .join('');
    const src = sources.length
      ? `<ol class="srcs">${sources
          .map(
            (s) =>
              `<li><span class="mono">${s.n}</span><a href="${esc(s.href)}"${s.href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(s.title)}</a></li>`,
          )
          .join('')}</ol>`
      : '';
    return body + src;
  }

  async function ask(q: string) {
    if (busy) return;
    busy = true;
    input.value = '';
    root.querySelector('[data-ask-suggest]')?.remove();
    bubble('user', esc(q));
    const wait = bubble('bot', '<span class="typing" aria-label="Thinking"><i></i><i></i><i></i></span>');
    let answer = '';
    let sources: Source[] = [];
    try {
      if (ENDPOINT) {
        const res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ question: q, history: history.slice(-6) }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { answer: string; sources: Source[] };
        answer = data.answer;
        sources = data.sources || [];
      } else throw new Error('offline');
    } catch {
      ({ answer, sources } = local(q));
      await new Promise((r) => setTimeout(r, 450));
    }
    wait.innerHTML = renderAnswer(answer, sources);
    log.scrollTop = log.scrollHeight;
    history.push({ role: 'user', content: q }, { role: 'assistant', content: answer });
    busy = false;
    unlock('ask');
  }

  /** Extractive answer: the best-matching sentences from the best-matching chunks. */
  function local(q: string): { answer: string; sources: Source[] } {
    const lower = q.toLowerCase();
    if (/^(hi|hey|hello|yo|hiya)\b/.test(lower) && lower.length < 20)
      return { answer: 'Hi! Ask me anything about Nagalekha’s work: projects, experience, skills, or how to reach her.', sources: [] };

    const byTitle = (t: string) => chunks.find((c) => c.title === t)!;
    const forced: Chunk[] = [];
    if (/contact|email|reach|hire|interview|get in touch|phone|linkedin/.test(lower)) forced.push(byTitle('Contact'));
    if (/r[eé]sum[eé]|\bcv\b/.test(lower)) forced.push(byTitle('Contact'));
    if (/sponsor|visa|authori[sz]|relocat|remote|availab|start date|notice/.test(lower)) forced.push(byTitle('Work authorization and availability'));

    const hits = index.search(q, 6);
    const pool = [...forced, ...hits.filter((h) => h.score > 1.1).map((h) => h.doc)].filter(
      (c, i, a) => c && a.indexOf(c) === i,
    );
    if (!pool.length)
      return {
        answer:
          'I couldn’t find that on this site, and I’d rather say so than guess. I know about Nagalekha’s experience, projects, skills, education, writing and open-source work. You can also email her: ' +
          byTitle('Contact').text.match(/[\w.+-]+@[\w.-]+\w/)![0],
        sources: [],
      };

    const qt = new Set(tokenize(q));
    type Sent = { s: string; score: number; chunk: Chunk; rank: number };
    const sents: Sent[] = [];
    pool.slice(0, 4).forEach((c, rank) => {
      const parts = c.text.split(/(?<=[.!?])\s+(?=[A-Z0-9“"])/);
      parts.forEach((s, j) => {
        const toks = tokenize(s);
        const overlap = toks.filter((t) => qt.has(t)).length;
        const score = overlap * 2 + (forced.includes(c) ? 3 : 0) + (4 - rank) * 0.6 + (j === 0 ? 0.4 : 0);
        if (s.trim().length > 20) sents.push({ s: s.trim(), score, chunk: c, rank });
      });
    });
    const chosen: Sent[] = [];
    for (const s of sents.sort((a, b) => b.score - a.score)) {
      if (chosen.length >= 3) break;
      if (chosen.filter((c) => c.chunk === s.chunk).length >= 2) continue;
      chosen.push(s);
    }
    chosen.sort((a, b) => a.rank - b.rank);
    const sources: Source[] = [];
    const lines = chosen.map((c) => {
      let n = sources.find((s) => s.title === c.chunk.title)?.n;
      if (!n) {
        n = sources.length + 1;
        sources.push({ n, title: c.chunk.title, href: c.chunk.href });
      }
      return `${c.s.replace(/^At ([^:]+): (\w)/, (_m, co: string, ch: string) => `At ${co}, she ${ch.toLowerCase()}`)} [${n}]`;
    });
    return { answer: lines.join('\n\n'), sources };
  }
}
