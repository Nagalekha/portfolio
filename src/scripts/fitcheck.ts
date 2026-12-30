/**
 * Job-fit check. Everything runs locally: skill spotting with a dictionary,
 * evidence prepared at build time, and BM25 to rank my most relevant experience.
 */
import { Index, esc } from './retrieve';
import { unlock, pow } from './play';

type Ev = { t: string; h: string; s: string };
type Skill = { n: string; g: string; f: string; near: string[]; ev: Ev[] };
type Doc = { t: string; h: string; s: string };
type Data = { skills: Skill[]; docs: Doc[]; email: string; name: string };

const START = new Date(2020, 8, 1); // first engineering job, Sep 2020

export function initFit(root: HTMLElement) {
  const data = JSON.parse(root.dataset.fitData!) as Data;
  const form = root.querySelector<HTMLFormElement>('[data-fit-form]')!;
  const jd = root.querySelector<HTMLTextAreaElement>('[data-fit-jd]')!;
  const count = root.querySelector('[data-fit-count]')!;
  const empty = root.querySelector<HTMLElement>('[data-fit-empty]')!;
  const report = root.querySelector<HTMLElement>('[data-fit-report]')!;
  const index = new Index(data.docs, (d) => `${d.t} ${d.s}`);
  const byName = new Map(data.skills.map((s) => [s.n, s]));
  const years = Math.floor((Date.now() - START.getTime()) / (365.25 * 864e5));

  const words = () => (jd.value.trim() ? jd.value.trim().split(/\s+/).length : 0);
  jd.addEventListener('input', () => (count.textContent = `${words()} words`));
  root.querySelectorAll<HTMLButtonElement>('[data-fit-sample]').forEach((b) =>
    b.addEventListener('click', () => {
      jd.value = b.dataset.fitSample!;
      count.textContent = `${words()} words`;
      run();
    }),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });

  function run() {
    const text = jd.value.trim();
    if (words() < 8) {
      jd.focus();
      jd.placeholder = 'Paste a bit more of the job description (a few lines at least).';
      return;
    }

    // Lines under "nice to have / preferred / bonus" count half.
    let preferred = false;
    const found = new Map<string, number>();
    for (const line of text.split(/\n+/)) {
      if (/nice[- ]to[- ]have|preferred|bonus|a plus|pluses|desired/i.test(line)) preferred = true;
      else if (/required|requirements|minimum|basic qualifications|must have|what you.ll need|qualifications/i.test(line)) preferred = false;
      const w = preferred || /\b(?:bonus|plus|nice to have|preferred)\b/i.test(line) ? 0.5 : 1;
      for (const s of data.skills) {
        if (new RegExp(s.f, 'i').test(line)) found.set(s.n, Math.max(found.get(s.n) ?? 0, w));
      }
    }
    // Generic umbrella terms only count if nothing more specific in their group matched.
    for (const g of ['Frontend', 'Backend']) {
      const specific = [...found.keys()].some((n) => byName.get(n)!.g === g && n !== g);
      if (specific) found.delete(g);
    }

    const matched: Skill[] = [];
    const gaps: { s: Skill; near: Skill[] }[] = [];
    let total = 0;
    let got = 0;
    for (const [n, w] of found) {
      const s = byName.get(n)!;
      total += w;
      if (s.ev.length) {
        matched.push(s);
        got += w;
      } else {
        const near = s.near.map((x) => byName.get(x)!).filter((x) => x && x.ev.length);
        gaps.push({ s, near });
        if (near.length) got += w * 0.4;
      }
    }
    const weightOf = (s: Skill) => found.get(s.n) ?? 0;
    matched.sort((a, b) => weightOf(b) - weightOf(a) || b.ev.length - a.ev.length);

    const score = total ? Math.round((got / total) * 100) : 0;
    const verdict = !total ? 'Not enough to go on' : score >= 80 ? 'Strong fit' : score >= 60 ? 'Good fit' : 'Partial fit';

    // Years and degree.
    const yr = text.match(/(\d{1,2})\s*\+?\s*(?:-\s*\d+\s*)?(?:or more\s+)?years?/i);
    const need = yr ? +yr[1] : null;
    const wantsDegree = /bachelor|master|\bb\.?s\.?\b|\bm\.?s\.?\b|degree|ph\.?d/i.test(text);
    const checks: [boolean, string][] = [];
    if (need !== null)
      checks.push([years >= need, `${need}+ years asked · ${years}+ years since 2020${years >= need ? '' : ' (close)'}`]);
    if (wantsDegree) checks.push([true, 'Degree · MS Software Engineering (Northeastern), BE Computer Science']);
    checks.push([true, 'Based in Boston, MA · open to SWE roles']);

    const top = index.search(text, 5);

    const title = (text.split('\n').find((l) => l.trim().length > 3) || 'this role').trim().slice(0, 80);
    const summary = [
      `${data.name}: fit check for "${title}"`,
      `Fit: ${score}% (${verdict.toLowerCase()}) · ${matched.length} of ${found.size} listed skills backed by shipped work`,
      matched.length ? `Matched: ${matched.map((s) => s.n).join(', ')}` : '',
      gaps.length
        ? `Gaps: ${gaps.map((g) => g.s.n + (g.near.length ? ` (transferable: ${g.near.map((x) => x.n).join(', ')})` : '')).join('; ')}`
        : 'Gaps: none of the listed skills',
      `Experience: ${years}+ years (SRE at SS&C Technologies; co-founder of Ticketdude; Gupshup; DotGo). MS Software Engineering, Northeastern.`,
      top.length ? `Most relevant: ${top.slice(0, 3).map((h) => h.doc.s.replace(/^At [^:]+: /, '')).join(' | ')}` : '',
      `Portfolio: ${location.origin}${location.pathname} · Email: ${data.email}`,
    ]
      .filter(Boolean)
      .join('\n');

    const ring = 2 * Math.PI * 52;
    report.innerHTML = `
      <div class="fr-top">
        <div class="fr-score" style="--p:${score / 100}">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" class="track"/>
            <circle cx="60" cy="60" r="52" class="bar" stroke-dasharray="${ring}" stroke-dashoffset="${ring}"/>
          </svg>
          <span class="num"><b data-fit-num>0</b>%</span>
        </div>
        <div class="fr-verdict">
          <p class="mono fr-k">Fit report</p>
          <h3>${esc(verdict)}</h3>
          <p class="muted">${matched.length} of ${found.size} skills in this post are backed by shipped work${gaps.length ? `, ${gaps.length} ${gaps.length === 1 ? 'is a gap' : 'are gaps'}` : ''}.</p>
          <ul class="fr-checks">${checks.map(([ok, t]) => `<li class="${ok ? 'ok' : 'warn'}">${esc(t)}</li>`).join('')}</ul>
        </div>
      </div>

      ${
        matched.length
          ? `<div class="fr-block">
        <h4 class="mono">Skills with proof <span>${matched.length}</span></h4>
        <ul class="fr-skills">${matched
          .map(
            (s) => `<li><details><summary><span class="tick" aria-hidden="true">✓</span>${esc(s.n)}${weightOf(s) < 1 ? '<em>nice to have</em>' : ''}<span class="ev-n mono">${s.ev.length} source${s.ev.length > 1 ? 's' : ''}</span></summary>
            <ul class="fr-ev">${s.ev
              .map((e) => `<li><a href="${esc(e.h)}"${e.h.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(e.t)}</a><p>${esc(e.s)}</p></li>`)
              .join('')}</ul></details></li>`,
          )
          .join('')}</ul>
      </div>`
          : ''
      }

      ${
        gaps.length
          ? `<div class="fr-block">
        <h4 class="mono">Gaps, honestly <span>${gaps.length}</span></h4>
        <ul class="fr-gaps">${gaps
          .map(
            (g) =>
              `<li><b>${esc(g.s.n)}</b>${g.near.length ? `<span>Not used in production yet. Closest: ${g.near.map((x) => esc(x.n)).join(', ')}.</span>` : '<span>Not something I’ve shipped yet.</span>'}</li>`,
          )
          .join('')}</ul>
      </div>`
          : ''
      }

      ${
        top.length
          ? `<div class="fr-block">
        <h4 class="mono">Most relevant experience</h4>
        <ol class="fr-exp">${top
          .map((h) => `<li><a href="${esc(h.doc.h)}"${h.doc.h.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(h.doc.t)}</a><p>${esc(h.doc.s.replace(/^At [^:]+: /, ''))}</p></li>`)
          .join('')}</ol>
      </div>`
          : ''
      }

      <div class="fr-actions">
        <button class="btn btn-primary" type="button" data-fit-copy>Copy summary</button>
        <a class="btn" href="mailto:${esc(data.email)}?subject=${encodeURIComponent(`Role: ${title}`)}&body=${encodeURIComponent(`Hi Nagalekha,\n\nI ran your fit check for this role and would like to talk.\n\n${summary}\n`)}">Email Nagalekha about this role</a>
      </div>
      <p class="fr-note muted">Skill matching is keyword based, so read it as a quick first pass. Every “proof” links to the work it comes from.</p>
    `;
    empty.hidden = true;
    report.hidden = false;

    // Animate the score.
    const bar = report.querySelector<SVGCircleElement>('.bar')!;
    const num = report.querySelector('[data-fit-num]')!;
    requestAnimationFrame(() => (bar.style.strokeDashoffset = String(ring * (1 - score / 100))));
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      num.textContent = String(Math.round(score * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    report.querySelector('[data-fit-copy]')!.addEventListener('click', async (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      try {
        await navigator.clipboard.writeText(summary);
        btn.textContent = 'Copied ✓';
        const r = btn.getBoundingClientRect();
        pow(r.left + r.width / 2, r.top, 'COPIED!');
      } catch {
        btn.textContent = 'Copy failed';
      }
      setTimeout(() => (btn.textContent = 'Copy summary'), 2200);
    });

    if (innerWidth < 1000) report.scrollIntoView({ behavior: 'smooth', block: 'start' });
    unlock('fit');
  }
}
