// One-time setup: creates the free D1 database (or reuses it), writes its id
// into wrangler.toml, deploys the worker and prints its URL.
// Run from this folder:  npm install && npx wrangler login && npm run setup
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const NAME = 'portfolio-counter';
const run = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] });

let id = '';
try {
  const list = JSON.parse(run('npx wrangler d1 list --json'));
  id = list.find((d) => d.name === NAME)?.uuid || '';
} catch {}

if (!id) {
  console.log(`Creating D1 database "${NAME}"…`);
  const out = run(`npx wrangler d1 create ${NAME}`);
  id = out.match(/database_id"?\s*[:=]\s*"([0-9a-f-]{36})"/)?.[1] || '';
}
if (!id) {
  console.error('Could not find the database id. Run `npx wrangler d1 list` and paste it into wrangler.toml.');
  process.exit(1);
}

const toml = readFileSync('wrangler.toml', 'utf8').replace(/database_id = ".*"/, `database_id = "${id}"`);
writeFileSync('wrangler.toml', toml);
console.log(`Database id: ${id}`);

console.log('Deploying the worker…');
const out = run('npx wrangler deploy');
const url = out.match(/https:\/\/[\w.-]+\.workers\.dev/)?.[0];

// The key that unlocks your private stats page. Kept only on your computer (.admin-key, not committed)
// and in Cloudflare. Run `npm run setup -- --new-key` to replace it.
let key = existsSync('.admin-key') && !process.argv.includes('--new-key') ? readFileSync('.admin-key', 'utf8').trim() : '';
if (!key) {
  key = randomBytes(24).toString('base64url');
  writeFileSync('.admin-key', key + '\n', { mode: 0o600 });
}
execSync('npx wrangler secret put ADMIN_KEY', { input: key, stdio: ['pipe', 'ignore', 'inherit'] });

console.log('\nDone.');
console.log(`\nYour private stats key (also saved in counter/.admin-key):  ${key}`);
console.log('Open /portfolio/hq/ on your site and paste it in. Keep it to yourself.');
if (url) {
  console.log(`\nYour counter URL:  ${url}`);
  console.log(`Paste it into src/data/content.ts as  counter: '${url}',`);
} else {
  console.log(out);
}
