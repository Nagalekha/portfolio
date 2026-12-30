/**
 * The knowledge base behind "Ask about me" and the job-fit check.
 * Built from content.ts, so editing that file updates the answers too.
 * Each chunk is one self-contained fact with a label and a link to where it lives on the site.
 */
import {
  site,
  hero,
  experience,
  caseStudies,
  sideProjects,
  openSource,
  writing,
  about,
  socials,
  testimonials,
} from './content';

export type Chunk = {
  id: number;
  /** Short label shown as the source. */
  title: string;
  /** In-page anchor (#work) or an external URL. */
  href: string;
  text: string;
  /** Kind of source, used for ranking experience bullets in the fit check. */
  kind: 'profile' | 'role' | 'job' | 'project' | 'side' | 'oss' | 'writing' | 'education' | 'skills' | 'quote';
};

const strip = (html: string) => html.replace(/<[^>]+>/g, '');

function build(): Chunk[] {
  const out: Omit<Chunk, 'id'>[] = [];
  const add = (c: Omit<Chunk, 'id'>) => out.push(c);

  add({
    kind: 'profile',
    title: 'Profile',
    href: '#top',
    text: `${site.name} is a ${site.role.toLowerCase()} based in ${site.location}. She is currently a ${hero.status}. ${strip(hero.intro)} She is interested in software engineering roles in AI tooling, reliability and full-stack.`,
  });
  add({
    kind: 'profile',
    title: 'Contact',
    href: '#contact',
    text: `The best way to reach her is email: ${site.email}. Her résumé is linked at the top of this page and in the contact section. She is also on ${socials.slice(0, 2).map((s) => `${s.label} (${s.href})`).join(' and ')}.`,
  });
  add({
    kind: 'profile',
    title: 'Work authorization and availability',
    href: '#contact',
    text: 'She is based in Boston and open to software engineering roles. For availability, sponsorship or interview scheduling, email her directly.',
  });

  for (const j of experience.filter((j) => !j.hidden)) {
    const label = `${j.role}, ${j.company}`;
    add({
      kind: 'role',
      title: label,
      href: '#experience',
      text: `${j.role} at ${j.company} (${j.location}), ${j.period}${j.founder ? ', co-founded' : ''}. ${j.summary} Stack: ${j.stack.join(', ')}.`,
    });
    for (const h of j.highlights) add({ kind: 'job', title: label, href: '#experience', text: `At ${j.company}: ${h}` });
  }

  for (const c of caseStudies) {
    const href = `#${c.slug}`;
    add({ kind: 'project', title: c.title, href, text: `${c.title} (${c.kicker}, ${c.period}): ${c.summary} ${c.problem}` });
    add({ kind: 'project', title: c.title, href, text: `${c.title}: ${c.approach}` });
    add({
      kind: 'project',
      title: c.title,
      href,
      text: `Result of ${c.title}: ${c.outcome} Key numbers: ${c.stats.map((s) => `${s.value} ${s.label}`).join('; ')}. Stack: ${c.stack.join(', ')}.`,
    });
  }

  for (const p of sideProjects) {
    add({
      kind: 'side',
      title: p.title,
      href: p.href,
      text: `${p.title} (${p.kind}): ${p.description} Stack: ${p.stack.join(', ')}.`,
    });
  }

  for (const proj of openSource.projects) {
    add({
      kind: 'oss',
      title: `Open source: ${proj.name}`,
      href: '#open-source',
      text: `Open-source contributions to ${proj.name} (${proj.meta}): ${proj.prs
        .map((pr) => `PR #${pr.number} "${pr.title}" (${pr.status})`)
        .join('; ')}.`,
    });
  }

  add({ kind: 'writing', title: 'Writing', href: '#writing', text: `${writing.intro} Recent posts: ${writing.posts.map((p) => p.title).join('; ')}.` });
  add({
    kind: 'writing',
    title: 'Building in public',
    href: '#writing',
    text: `Projects she is building in public: ${writing.building.map((b) => `${b.name} (${b.track}): ${b.what}`).join(' ')}`,
  });
  add({ kind: 'writing', title: 'Research', href: '#writing', text: `Research paper: "${writing.paper.title}", ${writing.paper.venue}.` });

  for (const e of about.education) {
    add({ kind: 'education', title: e.school, href: '#about', text: `${e.degree}, ${e.school}, ${e.place}, ${e.period}. ${e.detail}.` });
  }
  add({ kind: 'profile', title: 'Story', href: '#about', text: about.story.join(' ') });
  add({ kind: 'profile', title: 'How she works', href: '#about', text: about.principles.map((p) => `${p.title}: ${p.body}`).join(' ') });
  add({ kind: 'skills', title: 'Toolkit', href: '#about', text: 'Her toolkit. ' + about.skills.map((g) => `${g.group}: ${g.items.join(', ')}`).join('; ') + '.' });

  for (const t of testimonials) {
    add({ kind: 'quote', title: `Recommendation: ${t.name}`, href: '#kind-words', text: `${t.name}, ${t.title} at ${t.org}, wrote: "${t.quote}"` });
  }

  return out.map((c, i) => ({ ...c, id: i + 1 }));
}

export const knowledge: Chunk[] = build();
