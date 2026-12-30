/**
 * Job-fit check. Everything runs locally: skill spotting with a dictionary,
 * evidence prepared at build time, and BM25 to rank my most relevant experience.
 */
import { track } from './track';
import { Index, esc } from './retrieve';
import { unlock, pow } from './play';
import { encodeJD, decodeJD, linkWith } from './tailor';

type Ev = { t: string; h: string; s: string };
type Skill = { n: string; g: string; f: string; near: string[]; ev: Ev[] };
type Doc = { t: string; h: string; s: string };
type CV = {
  role: string;
  location: string;
  intro: string;
  jobs: { role: string; company: string; period: string; summary: string }[];
  edu: { degree: string; school: string; period: string; detail: string }[];
  links: { label: string; href: string }[];
};
type Data = { skills: Skill[]; docs: Doc[]; email: string; name: string; cv: CV };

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

  // Shared report: ?fit=<compressed job description>
  const shared = new URLSearchParams(location.search).get('fit');
  if (shared) {
    decodeJD(shared).then((text) => {
      if (!text) return;
      jd.value = text;
      count.textContent = `${words()} words`;
      run(true);
      setTimeout(() => root.closest('section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 900);
    });
  }

  function run(fromLink = false) {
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

    const title = roleTitle(text);
    const summary = [
      `${data.name}: fit check for "${title}"`,
      `Fit: ${score}% (${verdict.toLowerCase()}) · ${matched.length} of ${found.size} listed skills backed by shipped work`,
      matched.length ? `Matched: ${matched.map((s) => s.n).join(', ')}` : '',
      gaps.length
        ? `Gaps: ${gaps.map((g) => g.s.n + (g.near.length ? ` (transferable: ${g.near.map((x) => x.n).join(', ')})` : '')).join('; ')}`
        : 'Gaps: none of the listed skills',
      `Experience: ${years}+ years (SRE at SS&C Technologies; co-founder of Ticketdude; Gupshup; DotGo). MS Software Engineering, Northeastern.`,
      top.length ? `Most relevant: ${top.slice(0, 3).map((h) => tidy(h.doc.s)).join(' | ')}` : '',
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
        <button class="btn" type="button" data-fit-share>Share this report</button>
        <button class="btn" type="button" data-fit-pdf>Download one-pager (PDF)</button>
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
        track('fit-copy');
        btn.textContent = 'Copied ✓';
        const r = btn.getBoundingClientRect();
        pow(r.left + r.width / 2, r.top, 'COPIED!');
      } catch {
        btn.textContent = 'Copy failed';
      }
      setTimeout(() => (btn.textContent = 'Copy summary'), 2200);
    });

    report.querySelector('[data-fit-share]')!.addEventListener('click', async (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const url = linkWith({ fit: await encodeJD(text) }) + '#fit';
      track('fit-share');
      try {
        if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: `Fit report: ${data.name}`, url });
        else {
          await navigator.clipboard.writeText(url);
          btn.textContent = 'Link copied ✓';
          setTimeout(() => (btn.textContent = 'Share this report'), 2200);
        }
      } catch {}
    });

    report.querySelector('[data-fit-pdf]')!.addEventListener('click', () => {
      track('onepager', `${score}%`);
      onePager({ title, score, verdict, matched, gaps, top: top.map((h) => h.doc), years });
    });

    if (innerWidth < 1000 && !fromLink) report.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Only the result is recorded, never the job description itself.
    track('fit', `${score}% ${verdict} · ${matched.length}/${found.size} skills`);
    unlock('fit');
  }
}

/* ------------------------------------------------------------------ */
/* One-page PDF: a print-ready page tailored to this job               */
/* ------------------------------------------------------------------ */
type OnePagerInput = {
  title: string;
  score: number;
  verdict: string;
  matched: Skill[];
  gaps: { s: Skill; near: Skill[] }[];
  top: Doc[];
  years: number;
};

/** A search chunk as a résumé bullet: no "At X:" prefix, no stat or stack tails. */
function tidy(s: string) {
  return s
    .replace(/^At [^:]+: /, '')
    .replace(/^Result of ([^:]+): /, '$1: ')
    .replace(/\s*(?:Key numbers|Stack): .*$/, '')
    .trim();
}

/** "Acme · Site Reliability" from a tailored link, else the post's first line. */
function roleTitle(text: string) {
  const q = new URLSearchParams(location.search);
  const company = (q.get('for') || '').replace(/[^\p{L}\p{N} &.'’-]/gu, '').trim().slice(0, 40);
  const first = (text.split('\n').find((l) => l.trim().length > 3) || 'this role').trim();
  const line = first.length > 60 ? first.slice(0, 60).replace(/[\s,.;:]+\S*$/, '') + '…' : first;
  return company ? `${company} · ${line}` : line;
}

function onePager(this: void, r: OnePagerInput) {
  const root = document.querySelector<HTMLElement>('[data-fit]')!;
  const d = JSON.parse(root.dataset.fitData!) as Data;
  const cv = d.cv;
  const site = location.origin + location.pathname;
  const proof = r.matched
    .slice(0, 8)
    .map((s) => `<li><b>${esc(s.n)}</b> · ${esc(s.ev[0]?.t || '')}</li>`)
    .join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${esc(d.name)}: ${esc(r.title)}</title>
<style>
  @page { size: letter; margin: 0.55in; }
  * { box-sizing: border-box; }
  body { font: 10.5pt/1.45 -apple-system, "Segoe UI", Inter, Helvetica, Arial, sans-serif; color: #12141c; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #d91e2f; padding-bottom: 8px; }
  h1 { font-size: 22pt; margin: 0; letter-spacing: .01em; }
  .role { font-size: 11pt; color: #3c4254; margin: 2px 0 0; }
  .contact { text-align: right; font-size: 9pt; color: #3c4254; }
  .for { margin: 12px 0; padding: 8px 12px; background: #f5efe2; border-left: 3px solid #d91e2f; font-size: 10pt; }
  h2 { font-size: 9pt; letter-spacing: .14em; text-transform: uppercase; color: #d91e2f; margin: 14px 0 6px; }
  p { margin: 0 0 6px; }
  ul { margin: 0; padding-left: 16px; }
  li { margin: 0 0 4px; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24px; }
  .job { display: flex; justify-content: space-between; gap: 12px; }
  .muted { color: #6c7186; }
  footer { margin-top: 14px; padding-top: 8px; border-top: 1px solid #ddd; font-size: 8.5pt; color: #6c7186; }
</style></head><body>
<header>
  <div><h1>${esc(d.name)}</h1><p class="role">${esc(cv.role)} · ${esc(cv.location)}</p></div>
  <div class="contact">${esc(d.email)}<br>${cv.links.map((l) => esc(l.href.replace(/^https?:\/\/(www\.)?/, ''))).join('<br>')}</div>
</header>
<div class="for"><b>Prepared for:</b> ${esc(r.title)} · ${r.matched.length} of ${r.matched.length + r.gaps.length} listed skills backed by shipped work · ${r.years}+ years of experience</div>
<h2>Summary</h2>
<p>${esc(cv.intro)}</p>
<div class="cols">
  <div><h2>Skills this role asks for</h2><ul>${proof}</ul></div>
  <div><h2>Most relevant work</h2><ul>${r.top
    .slice(0, 4)
    .map((t) => `<li>${esc(tidy(t.s))}</li>`)
    .join('')}</ul></div>
</div>
<h2>Experience</h2>
${cv.jobs.map((j) => `<div class="job"><span><b>${esc(j.role)}</b>, ${esc(j.company)}: ${esc(j.summary)}</span><span class="muted">${esc(j.period)}</span></div>`).join('')}
<h2>Education</h2>
${cv.edu.map((e) => `<div class="job"><span><b>${esc(e.degree)}</b>, ${esc(e.school)} <span class="muted">· ${esc(e.detail)}</span></span><span class="muted">${esc(e.period)}</span></div>`).join('')}
<footer>Full portfolio, case studies and recommendation letters: ${esc(site)}</footer>
<script>window.onload = () => { window.print(); };<\/script>
</body></html>`;
  const w = window.open('', '_blank');
  if (!w) {
    // Pop-up blocked: download the page instead; it prints the same way.
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    a.download = `Nagalekha_Ramesh_${r.title.replace(/[^\w]+/g, '_').slice(0, 40)}.html`;
    a.click();
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}
