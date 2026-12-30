/**
 * Tiny BM25 search, shared by "Ask about me", the fit check and the war-room demo.
 * No dependencies; fast enough for a few hundred short documents.
 */
const STOP = new Set(
  'a an and are as at be been but by can did do does for from had has have he her hers him his how i if in into is it its me my of on or our she so than that the their them then there these they this to too us was we were what when where which who why will with you your about would could should any some more most also just very much many like get got make made use used using work worked working'.split(
    ' ',
  ),
);

/** Lowercase, split, drop stop words, light stemming. Keeps tokens like c++, c#, node.js. */
export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9][a-z0-9+#.]*[a-z0-9+#]|[a-z0-9]/g) || [])
    .map((t) => t.replace(/\.(js)$/, 'js'))
    .filter((t) => !STOP.has(t))
    .map(stem);
}

function stem(t: string) {
  if (t.length < 5) return t;
  return t
    .replace(/ies$/, 'y')
    .replace(/(ing|ed)$/, '')
    .replace(/(?<!s)s$/, '');
}

export type Hit<T> = { doc: T; score: number; index: number };

export class Index<T> {
  private docs: T[];
  private toks: string[][];
  private df = new Map<string, number>();
  private avg = 0;
  constructor(docs: T[], text: (d: T) => string) {
    this.docs = docs;
    this.toks = docs.map((d) => tokenize(text(d)));
    let total = 0;
    for (const ts of this.toks) {
      total += ts.length;
      for (const t of new Set(ts)) this.df.set(t, (this.df.get(t) || 0) + 1);
    }
    this.avg = total / Math.max(1, docs.length);
  }
  search(query: string, k = 5): Hit<T>[] {
    const q = [...new Set(tokenize(query))];
    if (!q.length) return [];
    const N = this.docs.length;
    const k1 = 1.4;
    const b = 0.7;
    const hits: Hit<T>[] = [];
    this.toks.forEach((ts, i) => {
      let s = 0;
      for (const term of q) {
        let tf = 0;
        for (const t of ts) if (t === term) tf++;
        if (!tf) continue;
        const n = this.df.get(term) || 0;
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        s += (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * ts.length) / this.avg));
      }
      if (s > 0) hits.push({ doc: this.docs[i], score: s, index: i });
    });
    return hits.sort((a, b) => b.score - a.score).slice(0, k);
  }
}

/** Escape text for innerHTML. */
export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
