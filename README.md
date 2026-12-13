# Essay Coach

**Live app:** https://surafel.github.io/essay-coach/ — open it on any phone, tablet or computer and install it
(Chrome/Edge: *Install app* button; iPhone/iPad: Safari → Share → *Add to Home Screen*; Mac Safari: File →
*Add to Dock*). Instructions for each device are under **Settings** in the app.

A Progressive Web App that evaluates essays for four age groups (8–10, 11–13, 14–16, 17+), explains
weak areas with inline highlights, and gives targeted exercises to improve them.

- **Offline by default.** A rule-based checker runs in a Web Worker on the device: spelling (Hunspell),
  capitalization and punctuation, passive voice, wordiness, vague words, sentence length and variety,
  vocabulary range, paragraphing, transitions and topic consistency. Scores are 1–4 on six skills, judged
  against age-band targets (`web/src/rubrics/ageBands.ts`).
- **AI review on request only.** On a results page, the writer ticks a consent box and presses
  *Get full AI feedback*. Only then is the essay sent to Claude (Sonnet 5.5), which returns structured scores,
  quoted improvements and custom exercises. The call uses the API key saved in Settings, or, if none is saved,
  the optional proxy server in `server/` (used in local development).
- **No accounts.** Essays, scores and exercise progress live in IndexedDB in the browser.

## Run it

```bash
npm install
cp server/.env.example server/.env   # add your ANTHROPIC_API_KEY to use AI feedback
npm run dev                          # web on http://localhost:5173, API on http://localhost:8787
```

Without an API key everything works except the AI button, which shows a friendly error.

Production build of the PWA (installable, works offline after the first visit):

```bash
npm run build                 # outputs web/dist
npm run preview -w web        # serve the build at http://localhost:4173
npm start -w server           # the AI proxy, if you want AI feedback
```

Every push to `main` is tested and deployed to GitHub Pages by `.github/workflows/deploy-pages.yml`.

### AI feedback with your own key

The hosted site has no server. To use AI feedback, open **Settings → AI feedback key** and paste an Anthropic
API key (create one at https://console.anthropic.com/settings/keys). The app checks the key, saves it in that
browser only, and sends essays from the browser straight to Anthropic when you press *Get full AI feedback*.
Reviews are billed to that key's account. Only add a key on a device you trust, and consider a monthly spend
limit in the Anthropic Console.

To host it elsewhere, deploy `web/dist` to any static host. If you'd rather keep one shared key on a server
instead of asking users for keys, run `server/` somewhere Node can run, build the web app with
`VITE_API_BASE=https://your-api.example`, and add the web origin to `ALLOWED_ORIGINS` in `server/.env`.

## Server settings (`server/.env`)

| Variable | Default | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | — | Your Claude API key. Never sent to the browser. |
| `CLAUDE_MODEL` | `claude-sonnet-5-5` | Model for AI reviews (e.g. `claude-opus-5-5` for higher quality). |
| `RATE_LIMIT_PER_HOUR` | `20` | AI reviews allowed per IP address per hour. |
| `ALLOWED_ORIGINS` | localhost dev/preview | Comma-separated origins allowed to call the API. |
| `DAILY_LIMIT` | `200` | AI reviews allowed per day across all users. |
| `TRUST_PROXY` | `false` | `true` behind a hosting proxy, so rate limits use the real client IP. |

## Tests

```bash
npm test
```

Unit tests cover the text metrics, each issue detector, and scoring of a weak and a strong sample essay
for every age band (`web/src/analysis/__fixtures__/samples.ts`).

## Layout

```
shared/types.ts        skills, age bands, exercise and AI-review schemas (zod), used by web and server
web/src/analysis/      offline evaluator (metrics, spelling, conventions, style, structure, vocabulary, score)
web/src/exercises/     exercise bank + generator (bank exercises and exercises built from the essay itself)
web/src/pages/         Write, Results, Practice, My essays, Progress, Settings
server/src/            Hono proxy: POST /api/review → Claude structured output
```
