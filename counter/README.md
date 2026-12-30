# Visitor counter and lead stats

A tiny service on **Cloudflare Workers (free plan)** with a **D1 database (free)**. It powers:

- **"Visitors to HQ"** on the site: a public board of the top countries. It stays hidden until 300 visitors; add `?visitors` to the URL to preview it.
- **`/portfolio/hq/`**: your private lead dashboard. It needs the key that setup prints.

## Set it up (once, about 5 minutes)

You need Node.js and a free Cloudflare account. From this folder:

```bash
npm install
npx wrangler login
npm run setup
```

`setup` creates the database, deploys the worker, makes your private key (saved in `counter/.admin-key`, never committed) and prints:

1. **Your counter URL**: paste it into `src/data/content.ts` as `counter: 'https://…workers.dev'` and push.
2. **Your key**: open `https://nagalekha.github.io/portfolio/hq/` and paste it in. That browser is then excluded from the stats, so your own visits don't count.

Lost the key or want a new one? Run `npm run setup -- --new-key`.

### Optional: get pinged when a tailored link is opened

Create a Discord webhook (Server settings → Integrations → Webhooks) or pick a private [ntfy.sh](https://ntfy.sh) topic name, then:

```bash
npx wrangler secret put NOTIFY_URL
```

Paste the webhook URL (or `https://ntfy.sh/your-long-random-topic`). You'll get "Portfolio opened from your Stripe link (sre)" the moment it happens.

## What it records

Per visit: an anonymous random id (so return visits link up), country, region, city, the network's organisation name (from Cloudflare, e.g. "Stripe, Inc." on an office network or "Comcast" at home), referrer, `?for=` / `?role=` / `utm_*`, device type, language, time zone, time on page, scroll depth, sections read, and actions: résumé, email, LinkedIn/GitHub, fit check (score only), one-pager, shared reports, letters, interview answers, demos, tour, "Ask about me" (that a question was asked, not the question).

Never recorded: IP addresses, user agents, cookies, or anything typed into the page (job descriptions, questions). Bots and your own browser are skipped. Visitors with Do Not Track or Global Privacy Control are counted but not logged. Visit logs are deleted after a year. The site footer says this in one line.

## Free-plan limits

100,000 requests a day for the worker; D1 gives 5 GB and 100,000 writes a day. A portfolio uses a tiny fraction.
