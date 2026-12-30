/**
 * Tailored links. Send ?for=Stripe&role=sre with an application and the page
 * greets that company and leads with the most relevant work.
 * Roles live in content.ts (`roles`). Unknown values are ignored.
 */
type Role = { label: string; pitch: string; work: string[]; skills: string[] };

const clean = (s: string) =>
  s
    .replace(/[^\p{L}\p{N} &.'’-]/gu, '')
    .trim()
    .slice(0, 40);

export function initTailor() {
  const params = new URLSearchParams(location.search);
  const hero = document.querySelector<HTMLElement>('[data-roles]');
  if (!hero) return;
  const roles = JSON.parse(hero.dataset.roles!) as Record<string, Role>;
  const company = clean(params.get('for') || params.get('company') || '');
  const roleKey = (params.get('role') || '').toLowerCase();
  const role = roles[roleKey];
  if (!company && !role) return;

  // Greeting
  const note = hero.querySelector<HTMLElement>('[data-for-note]')!;
  hero.querySelector('[data-for-company]')!.textContent = company ? `the ${company} team` : 'you';
  hero.querySelector('[data-for-role]')!.textContent = role ? ` · ${role.label} role` : '';
  if (role) {
    const pitch = hero.querySelector<HTMLElement>('[data-for-pitch]')!;
    pitch.textContent = role.pitch;
    pitch.hidden = false;
  }
  note.hidden = false;
  if (company) document.title = `${document.title.split(':')[0]} · for ${company}`;

  if (!role) return;

  // Lead with the most relevant case files.
  const files = document.querySelector('.files');
  if (files) {
    const order = role.work;
    const items = Array.from(files.children) as HTMLElement[];
    items
      .sort((a, b) => idx(order, a.id) - idx(order, b.id))
      .forEach((li, i) => {
        files.appendChild(li);
        const no = li.querySelector('.f-no');
        if (no) no.textContent = `Case file ${String(i + 1).padStart(2, '0')}`;
      });
  }

  // And the matching skill panels first, keeping the wide/narrow rhythm.
  const panels = document.querySelector('.panels');
  if (panels) {
    const layout = ['wide', 'narrow', 'narrow', 'wide'];
    (Array.from(panels.children) as HTMLElement[])
      .sort((a, b) => idx(role.skills, a.dataset.key!) - idx(role.skills, b.dataset.key!))
      .forEach((li, i) => {
        panels.appendChild(li);
        li.classList.remove('wide', 'narrow');
        li.classList.add(layout[i] || 'narrow');
        const n = String(i + 1).padStart(2, '0');
        const ghost = li.querySelector('.ghost');
        const tag = li.querySelector('.p-tag');
        if (ghost) ghost.textContent = n;
        if (tag) tag.textContent = `Power ${n}`;
      });
  }
}

function idx(order: string[], key: string) {
  const i = order.indexOf(key);
  return i === -1 ? 99 : i;
}

/* Shareable fit reports: the job description travels in the URL, compressed. */
const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([data]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeJD(text: string) {
  const raw = new TextEncoder().encode(text.slice(0, 6000));
  if (typeof CompressionStream === 'undefined') return 'u' + b64url(raw);
  return 'z' + b64url(await pipe(raw, new CompressionStream('deflate-raw')));
}

export async function decodeJD(code: string) {
  try {
    const bytes = unb64url(code.slice(1));
    const raw = code[0] === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes;
    return new TextDecoder().decode(raw).slice(0, 6000);
  } catch {
    return '';
  }
}

/** The current URL with the given params set (keeps ?for= and ?role=). */
export function linkWith(extra: Record<string, string>) {
  const u = new URL(location.href);
  u.hash = '';
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
  return u.toString();
}
