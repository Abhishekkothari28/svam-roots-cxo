# SVAM The Roots: cxo landing page

Static export of the Roots paid-ads landing page (desktop `index.html` and phone `phone.html`).
The page sends phones (under 900px wide) to `phone.html`; add `?d=1` or `?m=1` to force a view.

- `api/yt.js`: serverless function that lists SVAM's construction-update YouTube playlist, newest first. No API key. Falls back to `rp/construction.json`.
- Deployed on Vercel (work account, project `svam-roots-cxo`). Exported from the local editor on 5 Dec 2026.
