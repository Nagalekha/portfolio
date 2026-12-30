# "Ask my AI" worker

The chat panel on the portfolio works without this: it answers from the site's own
content in the browser, with sources. Deploy this Cloudflare Worker to upgrade it to
Claude-written answers, still grounded in the same content and citing it.

## How it works

1. Every site build publishes `knowledge.json` (built from `src/data/content.ts`).
2. The worker fetches it (cached for an hour) and sends it to Claude as a cached
   system prompt, with instructions to answer only from it and cite sources as `[n]`.
3. It returns `{ answer, sources }` to the site.

Guardrails:
- It only accepts requests from `ALLOWED_ORIGIN`.
- It allows 8 questions per minute per IP. That limit is best effort, so for real
  protection add a Cloudflare rate-limiting rule.
- Questions are capped at 500 characters and 6 turns of history.
- Answers are capped at 1,024 tokens.

The model is `claude-haiku-5-5` (change `MODEL` in `src/index.ts` to use another).
A typical question costs a small fraction of a cent. Set a monthly spend limit in
your Anthropic Console account if you want a hard cap.

## Deploy

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY   # key from platform.claude.com, never committed
npx wrangler deploy
```

Wrangler prints the worker URL, e.g. `https://portfolio-ask.<you>.workers.dev`.

Then, in the GitHub repo, go to **Settings → Secrets and variables → Actions →
Variables** and add `PUBLIC_ASK_ENDPOINT` with that URL. Re-run the Pages deploy and
the chat switches to AI mode. If the worker is down, the site falls back to offline
answers automatically.

Local testing: put `ANTHROPIC_API_KEY=...` in `worker/.dev.vars` (git-ignored) and run
`npm run dev`.
