/**
 * Playable case studies, opened from the Projects files.
 * 1. Ticketdude check-in race: spreadsheet lookup vs. ticket scan.
 * 2. Incident war room: retrieval over sample incidents, with and without grounding.
 */
import { Index, esc } from './retrieve';
import { unlock, pow, burstAt } from './play';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;

/* ------------------------------------------------------------------ */
/* Check-in race                                                       */
/* ------------------------------------------------------------------ */
const FIRST = ['Priya', 'Aarav', 'Maya', 'Ethan', 'Sofia', 'Liam', 'Ananya', 'Noah', 'Zara', 'Lucas', 'Isha', 'Omar', 'Chloe', 'Arjun', 'Emma', 'Ravi', 'Nina', 'Leo', 'Divya', 'Sam', 'Tara', 'Kai', 'Meera', 'Jonah', 'Aisha', 'Ben', 'Rhea', 'Diego', 'Lena', 'Vikram'];
const LAST = ['Shah', 'Patel', 'Chen', 'Garcia', 'Kim', 'Nguyen', 'Iyer', 'Rao', 'Brown', 'Singh', 'Lopez', 'Khan', 'Park', 'Reddy', 'Murphy', 'Das', 'Cohen', 'Nair', 'Ali', 'Kumar', 'Fischer', 'Silva', 'Menon', 'Wright'];

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

type Guest = { name: string; email: string; ticket: string; type: string };

function makeGuests(seed: number) {
  const r = rng(seed);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const seen = new Set<string>();
  const rows: Guest[] = [];
  while (rows.length < 90) {
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    if (seen.has(name)) continue;
    seen.add(name);
    const [f, l] = name.toLowerCase().split(' ');
    rows.push({
      name,
      email: `${f}.${l}${Math.floor(r() * 90 + 10)}@${pick(['gmail.com', 'outlook.com', 'husky.neu.edu', 'duke.edu', 'yahoo.com'])}`,
      ticket: `TD-${Math.floor(r() * 9000 + 1000)}`,
      type: pick(['General', 'General', 'General', 'VIP', 'Student', 'Student']),
    });
  }
  // Three guests at the door, each with a look-alike in the list to keep you honest.
  const targets = [10, 41, 77].map((i) => rows[i]);
  targets.forEach((t, k) => {
    const [f, l] = t.name.split(' ');
    const twin = { ...t, name: k === 1 ? `${f} ${l}a` : `${f.slice(0, -1)}${f.endsWith('a') ? 'ah' : 'e'} ${l}`, ticket: `TD-${Math.floor(r() * 9000 + 1000)}` };
    rows.splice(Math.floor(r() * rows.length), 0, twin);
  });
  return { rows, targets };
}

export function initRace(dlg: HTMLDialogElement) {
  const stage = $('[data-race-stage]', dlg);
  const clock = $('[data-race-clock]', dlg);
  let timer = 0;
  let t0 = 0;
  let sheetTime = 0;
  let scanTime = 0;
  let penalty = 0;

  const fmt = (ms: number) => (ms / 1000).toFixed(1) + 's';
  const startClock = () => {
    t0 = performance.now();
    penalty = 0;
    cancelAnimationFrame(timer);
    const tick = () => {
      clock.textContent = fmt(performance.now() - t0 + penalty);
      timer = requestAnimationFrame(tick);
    };
    tick();
  };
  const stopClock = () => {
    cancelAnimationFrame(timer);
    return performance.now() - t0 + penalty;
  };

  function intro() {
    clock.textContent = '0.0s';
    stage.innerHTML = `
      <div class="rc-intro">
        <p class="rc-k mono">The setup</p>
        <h3>It’s 6:58 pm. Doors open at 7. Three guests are at your desk.</h3>
        <ol>
          <li><b>Round 1, the old way.</b> Find each guest in the organizer’s spreadsheet and check them in. It isn’t sorted, and some names look alike.</li>
          <li><b>Round 2, Ticketdude.</b> Scan their ticket.</li>
        </ol>
        <p class="muted">Then we scale your times up to a real 2,000-person event.</p>
        <button class="btn btn-primary" type="button" data-race-go>Start round 1</button>
      </div>`;
    $('[data-race-go]', stage).addEventListener('click', roundSheet);
  }

  function roundSheet() {
    const { rows, targets } = makeGuests(Math.floor(Math.random() * 1e6) + 7);
    let k = 0;
    stage.innerHTML = `
      <div class="rc-round">
        <div class="rc-ask">
          <span class="mono rc-k">Round 1 · Spreadsheet · Guest <b data-race-n>1</b>/3</span>
          <p>At the desk: <b data-race-name></b> <span class="mono muted">ticket <span data-race-ticket></span></span></p>
        </div>
        <div class="rc-sheet" data-lenis-prevent tabindex="0" aria-label="Guest list spreadsheet">
          <table>
            <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Ticket</th><th>Type</th><th>In</th></tr></thead>
            <tbody>${rows
              .map(
                (g, i) =>
                  `<tr data-row="${i}"><td>${i + 1}</td><td>${esc(g.name)}</td><td>${esc(g.email)}</td><td>${g.ticket}</td><td>${g.type}</td><td class="in"></td></tr>`,
              )
              .join('')}</tbody>
          </table>
        </div>
        <p class="rc-hint muted">Click the guest’s row. A wrong row costs you 3 seconds, like a real line would.</p>
      </div>`;
    const show = () => {
      $('[data-race-n]', stage).textContent = String(k + 1);
      $('[data-race-name]', stage).textContent = targets[k].name;
      $('[data-race-ticket]', stage).textContent = targets[k].ticket;
    };
    show();
    startClock();
    stage.querySelector('tbody')!.addEventListener('click', (e) => {
      const tr = (e.target as HTMLElement).closest('tr');
      if (!tr || tr.classList.contains('done')) return;
      const g = rows[+tr.dataset.row!];
      if (g === targets[k]) {
        tr.classList.add('done');
        tr.querySelector('.in')!.textContent = '✓';
        k++;
        if (k === 3) {
          sheetTime = stopClock();
          setTimeout(roundScan, 500);
        } else show();
      } else {
        penalty += 3000;
        tr.classList.remove('wrong');
        void tr.offsetWidth;
        tr.classList.add('wrong');
      }
    });
  }

  function roundScan() {
    const { targets } = makeGuests(Math.floor(Math.random() * 1e6) + 3);
    let k = 0;
    clock.textContent = '0.0s';
    stage.innerHTML = `
      <div class="rc-round rc-scan-round">
        <div class="rc-ask">
          <span class="mono rc-k">Round 2 · Ticketdude · Guest <b data-race-n>1</b>/3</span>
          <p>Round 1 took <b>${fmt(sheetTime)}</b>. Now scan each ticket.</p>
        </div>
        <div class="rc-scan">
          <button class="rc-phone" type="button" data-race-scan aria-label="Scan ticket">
            <span class="rc-ticket">
              <span class="mono">TICKETDUDE · ADMIT ONE</span>
              <b data-race-name></b>
              <svg viewBox="0 0 21 21" aria-hidden="true" data-race-qr></svg>
              <span class="mono" data-race-ticket></span>
            </span>
            <span class="rc-beam" aria-hidden="true"></span>
          </button>
          <div class="rc-log mono" data-race-log aria-live="polite"></div>
        </div>
        <p class="rc-hint muted">Tap the ticket to scan it.</p>
      </div>`;
    const qr = $('[data-race-qr]', stage);
    const show = () => {
      const r = rng(k * 977 + 13);
      let cells = '';
      for (let y = 0; y < 21; y++)
        for (let x = 0; x < 21; x++) {
          const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
          const on = finder ? x % 6 === 0 || y % 6 === 0 || (x % 7 > 1 && x % 7 < 5 && y % 7 > 1 && y % 7 < 5) || x === 20 || y === 20 : r() > 0.5;
          if (on) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
        }
      qr.innerHTML = cells;
      $('[data-race-n]', stage).textContent = String(k + 1);
      $('[data-race-name]', stage).textContent = targets[k].name;
      $('[data-race-ticket]', stage).textContent = targets[k].ticket;
    };
    show();
    startClock();
    const log = $('[data-race-log]', stage);
    const btn = $<HTMLButtonElement>('[data-race-scan]', stage);
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      btn.disabled = true;
      btn.classList.add('scanning');
      setTimeout(() => {
        btn.classList.remove('scanning');
        log.insertAdjacentHTML('afterbegin', `<p><span class="ok">✓ VALID</span> ${esc(targets[k].name)} · ${targets[k].ticket} · checked in</p>`);
        k++;
        btn.disabled = false;
        if (k === 3) {
          scanTime = stopClock();
          btn.disabled = true;
          setTimeout(result, 450);
        } else show();
      }, 260);
    });
  }

  function result() {
    const per = (ms: number) => ms / 3;
    const scale = (ms: number) => {
      const min = (per(ms) * 2000) / 60000;
      return min >= 60 ? `${(min / 60).toFixed(1)} hours` : `${Math.round(min)} minutes`;
    };
    const x = Math.max(1, sheetTime / Math.max(scanTime, 1));
    stage.innerHTML = `
      <div class="rc-result">
        <p class="rc-k mono">Field test complete</p>
        <h3>Scanning was <em>${x.toFixed(x < 10 ? 1 : 0)}× faster</em>.</h3>
        <div class="rc-bars">
          <div><span class="mono">Spreadsheet</span><i style="--w:1"></i><b>${fmt(sheetTime)}</b></div>
          <div><span class="mono">Ticketdude</span><i style="--w:${Math.max(0.03, scanTime / sheetTime)}"></i><b>${fmt(scanTime)}</b></div>
        </div>
        ${x < 2 ? '<p class="muted">Fast hands! Now picture guest 1,400 at 9 pm, with a line out the door and a spreadsheet that’s scrolled past them twice.</p>' : ''}
        <p>At your pace, 2,000 guests would take <b>${scale(sheetTime)}</b> by spreadsheet and <b>${scale(scanTime)}</b> by scanning, if one person did it all.</p>
        <p class="rc-real">At a real 2,000-person event, check-in went from <b>5 hours to 30 minutes</b> after we shipped this. The idea came from standing at the registration desk and watching where the line got stuck.</p>
        <div class="rc-actions">
          <button class="btn" type="button" data-race-again>Race again</button>
          <a class="btn btn-primary" href="#ticketdude" data-dialog-close>Read the case file</a>
        </div>
      </div>`;
    $('[data-race-again]', stage).addEventListener('click', intro);
    $('[data-dialog-close]', stage).addEventListener('click', () => dlg.close());
    const r = dlg.getBoundingClientRect();
    burstAt(r.left + r.width / 2, r.top + 120);
    unlock('demo');
  }

  dlg.addEventListener('close', () => cancelAnimationFrame(timer));
  dlg.addEventListener('demo:open', intro);
}

/* ------------------------------------------------------------------ */
/* Incident war room                                                   */
/* ------------------------------------------------------------------ */
type Inc = { id: string; title: string; svc: string; when: string; text: string; cause: string; fix: string; mins: number };

// Made up for the demo. The real assistant runs on internal ServiceNow data.
const INCIDENTS: Inc[] = [
  { id: 'INC-20418', title: 'Login page returning 502 Bad Gateway', svc: 'auth-gateway', when: 'Mar 2025', text: 'login sso 502 bad gateway errors spike users cannot sign in load balancer upstream', cause: 'An auth-gateway pod pool ran out of memory after a config push and kept restarting behind the load balancer.', fix: 'Roll back the config, then raise the pod memory limit and restart the deployment.', mins: 34 },
  { id: 'INC-19877', title: 'SSO sign-in failing for EU tenants', svc: 'auth-gateway', when: 'Jan 2025', text: 'sso login sign in failing saml certificate tenant eu error 500 502', cause: 'The SAML signing certificate for the EU identity provider had expired.', fix: 'Rotate the IdP certificate and clear the auth-gateway metadata cache.', mins: 52 },
  { id: 'INC-21002', title: 'Disk full on db-replica-3', svc: 'postgres', when: 'Apr 2025', text: 'disk full no space left on device database replica postgres wal replication lag storage', cause: 'Write-ahead logs piled up because a stalled replication slot was never dropped.', fix: 'Drop the stale replication slot, then archive old WAL files and add a disk alert at 80%.', mins: 41 },
  { id: 'INC-18560', title: 'Replication lag over 10 minutes', svc: 'postgres', when: 'Nov 2024', text: 'replication lag database replica postgres slow queries vacuum storage io', cause: 'A long-running analytics query blocked vacuum on the primary.', fix: 'Cancel the query, move analytics to the reporting replica, and set statement timeouts.', mins: 63 },
  { id: 'INC-20733', title: 'Payment API p99 latency above 4s', svc: 'payments-api', when: 'Mar 2025', text: 'payment api latency slow p99 timeout checkout spike connection pool database', cause: 'The database connection pool was too small after traffic doubled for a sale.', fix: 'Raise the pool size, add a read replica for lookups, and alert on pool saturation.', mins: 47 },
  { id: 'INC-19210', title: 'Checkout timeouts after deploy', svc: 'payments-api', when: 'Dec 2024', text: 'checkout timeout deploy release latency payment errors retry storm', cause: 'A new release retried failed calls without backoff, causing a retry storm.', fix: 'Roll back, then add exponential backoff and a circuit breaker to the client.', mins: 29 },
  { id: 'INC-21190', title: 'TLS certificate expired on CDN edge', svc: 'cdn', when: 'May 2025', text: 'certificate expired ssl tls cdn edge akamai browser warning https error', cause: 'Auto-renewal failed because a DNS validation record had been deleted.', fix: 'Restore the DNS record, renew the certificate, and purge the edge cache.', mins: 38 },
  { id: 'INC-20055', title: 'Stale assets served after release', svc: 'cdn', when: 'Feb 2025', text: 'cdn cache stale assets old version release akamai purge javascript css', cause: 'The release pipeline skipped the cache purge step.', fix: 'Purge the CDN cache and make the purge step required in the pipeline.', mins: 22 },
  { id: 'INC-19655', title: 'Kafka consumer lag on notifications', svc: 'notifications', when: 'Jan 2025', text: 'kafka consumer lag notifications delayed emails queue backlog partition rebalance', cause: 'Consumers kept rebalancing because processing exceeded max.poll.interval.', fix: 'Raise max.poll.interval, reduce batch size, and scale consumers to match partitions.', mins: 56 },
  { id: 'INC-20901', title: 'Pods crash-looping in search service', svc: 'search', when: 'Apr 2025', text: 'pods crashloopbackoff kubernetes search service oom killed memory restart', cause: 'A new index mapping doubled memory use, so pods were OOM-killed.', fix: 'Roll back the mapping, raise memory limits, and add a memory alert per pod.', mins: 44 },
  { id: 'INC-18999', title: 'High error rate on file upload', svc: 'documents', when: 'Nov 2024', text: 'file upload error 413 500 s3 documents large files timeout proxy', cause: 'A proxy body-size limit rejected uploads over 50 MB.', fix: 'Raise the proxy limit and move large uploads to pre-signed S3 URLs.', mins: 31 },
  { id: 'INC-21240', title: 'Capacity dashboard queries timing out', svc: 'reporting', when: 'May 2025', text: 'dashboard slow query timeout capacity planning metrics splunk aggregation', cause: 'Each dashboard load ran a full scan over raw metrics.', fix: 'Pre-aggregate on a schedule and serve the dashboard from a cached API.', mins: 70 },
];

const PRESETS = ['Users getting 502 on login', 'No space left on device on a database replica', 'Checkout is slow, p99 latency spiking', 'Browser shows certificate expired on our CDN', 'Pods keep restarting with OOMKilled'];

export function initWarRoom(dlg: HTMLDialogElement) {
  const index = new Index(INCIDENTS, (i) => `${i.title} ${i.svc} ${i.text} ${i.cause}`);
  const form = $<HTMLFormElement>('[data-wr-form]', dlg);
  const input = $<HTMLInputElement>('[data-wr-input]', dlg);
  const out = $('[data-wr-out]', dlg);
  const presets = $('[data-wr-presets]', dlg);
  let grounded = true;
  let last: { q: string; hits: ReturnType<typeof index.search> } | null = null;
  let runs = 0;

  presets.innerHTML = PRESETS.map((p) => `<button type="button" class="chip">${esc(p)}</button>`).join('');
  presets.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    input.value = b.textContent!;
    go();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    go();
  });

  function go() {
    const q = input.value.trim();
    if (!q) return input.focus();
    const hits = index.search(q, 3);
    last = { q, hits };
    out.innerHTML = `<div class="wr-search mono"><span class="spin" aria-hidden="true"></span> Searching <b data-wr-n>0</b> past incidents…</div>`;
    const n = $('[data-wr-n]', out);
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      n.textContent = Math.round(10000 * k).toLocaleString();
      if (k < 1) requestAnimationFrame(step);
      else render();
    };
    requestAnimationFrame(step);
  }

  function render() {
    if (!last) return;
    const { hits } = last;
    if (!hits.length) {
      out.innerHTML = `<div class="wr-none"><p><b>No similar incidents found.</b></p><p class="muted">So the copilot says that, instead of making something up. Try describing the symptom: an error code, a service, what users see.</p></div>`;
      return;
    }
    const max = hits[0].score;
    const top = Math.min(97, Math.round(64 + 4.5 * max));
    const sims = hits.map((h) => Math.max(18, Math.round((h.score / max) * top)));
    const [a, b] = hits.map((h) => h.doc);
    const median = Math.round(hits.map((h) => h.doc.mins).sort((x, y) => x - y)[Math.floor(hits.length / 2)]);
    const cite = (n: number) => `<button type="button" class="cite" data-cite="${n}" aria-label="Source ${n}">${n}</button>`;
    const answer = grounded
      ? `<p><b>Most likely:</b> ${esc(a.cause)} ${cite(1)}</p>
         <p><b>Try first:</b> ${esc(a.fix)} ${cite(1)}</p>
         ${b && sims[1] >= 40 ? `<p><b>If that doesn’t clear it:</b> ${esc(b.fix)} ${cite(2)}</p>` : ''}
         <p class="muted">Similar incidents took a median of ${median} minutes to resolve.</p>`
      : `<p>This looks like it could be a network or configuration issue. Try restarting the affected servers, clearing any caches, and checking recent deployments. You may also want to scale up your infrastructure. If the problem continues, contact your cloud provider’s support team.</p>`;

    out.innerHTML = `
      <div class="wr-cols">
        <div class="wr-hits">
          <h4 class="mono">Similar past incidents</h4>
          <ol>${hits
            .map(
              (h, i) => `<li data-src="${i + 1}">
              <div class="wr-h"><span class="mono wr-n">${i + 1}</span><span class="mono">${h.doc.id}</span><span class="mono muted">${h.doc.svc} · ${h.doc.when}</span></div>
              <b>${esc(h.doc.title)}</b>
              <div class="wr-sim"><i style="--w:${sims[i] / 100}"></i><span class="mono">${sims[i]}% similar</span></div>
              <p class="muted">Fixed in ${h.doc.mins} min · ${esc(h.doc.fix)}</p>
            </li>`,
            )
            .join('')}</ol>
        </div>
        <div class="wr-answer ${grounded ? '' : 'loose'}">
          <div class="wr-ah">
            <h4 class="mono">Copilot answer</h4>
            <div class="wr-toggle" role="radiogroup" aria-label="Answer mode">
              <button type="button" role="radio" aria-checked="${grounded}" data-wr-mode="1">Grounded</button>
              <button type="button" role="radio" aria-checked="${!grounded}" data-wr-mode="0">Generic chatbot</button>
            </div>
          </div>
          ${answer}
          <p class="wr-badge mono">${grounded ? `✓ Every claim cites a past incident` : '⚠ No sources. Sounds confident, can’t be checked.'}</p>
        </div>
      </div>`;
    out.querySelectorAll<HTMLButtonElement>('[data-wr-mode]').forEach((btn) =>
      btn.addEventListener('click', () => {
        grounded = btn.dataset.wrMode === '1';
        render();
      }),
    );
    out.querySelectorAll<HTMLButtonElement>('.cite').forEach((c) => {
      const li = out.querySelector<HTMLElement>(`[data-src="${c.dataset.cite}"]`);
      const on = () => li?.classList.add('lit');
      const off = () => li?.classList.remove('lit');
      c.addEventListener('mouseenter', on);
      c.addEventListener('mouseleave', off);
      c.addEventListener('focus', on);
      c.addEventListener('blur', off);
      c.addEventListener('click', () => li?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    });
    runs++;
    if (runs === 2) {
      unlock('demo');
      const r = out.getBoundingClientRect();
      pow(r.left + r.width / 2, r.top + 20, 'RESOLVED!');
    }
  }

  dlg.addEventListener('demo:open', () => setTimeout(() => input.focus(), 50));
}
