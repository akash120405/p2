# Reality Check / Field Copilot

An interactive front-end prototype for EY Techathon 7.0 Problem Statement 2: **AI for every worker**.

The experience demonstrates a guided service-task workflow for a retail kiosk installation. It includes:

- checklist-driven task progression and workflow state;
- linked photo and voice-note evidence with confidence signals;
- Hinglish transcript handling;
- deterministic validation rules and contradiction highlighting;
- missing-evidence and expert-review escalation states;
- an audit trail indicator and review-ready dossier download.
- a premium black / ivory / espresso visual system designed for an operations workspace;
- a Copilot command bar that calls `/api/reality-check` through Vercel's server-side runtime;
- a next-best-action card and compact evidence timeline for faster triage.

This is a static site with no external runtime dependencies. Open `index.html` locally or deploy the folder to any static host.

## Run locally

Use any static file server, for example:

```bash
npx serve .
```

The website is intentionally a prototype: it does not make professional, safety, medical, engineering, legal or financial decisions. Those conclusions are surfaced for qualified expert review.

## Vercel AI gateway

The browser never receives an API key. The Copilot panel sends task context to `api/reality-check.js`, which reads the first available server-side environment variable in Vercel:

- `OPENAI_API_KEY` (optional `OPENAI_MODEL`)
- `GEMINI_API_KEY` (optional `GEMINI_MODEL`)
- `ANTHROPIC_API_KEY` (optional `ANTHROPIC_MODEL`)

If no provider key is available, the route returns a safe rule-based response so the demo remains usable. Existing Vercel environment variables are therefore used only on the server and are never committed to GitHub or exposed to the client.

