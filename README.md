# SUTRA — Tradition, Reimagined

Full-stack luxury Bangladeshi fashion platform featuring:
- 10 curated heritage garments (Dhakai Jamdani, Mirpur Katan, Tangail Muslin, Anarkali, Kurti, Royal Panjabi, Khadi Shirt, Muslin Gown)
- Instant **English / বাংলা** localization and **Obsidian Dark / Warm Muslin Light** themes
- Prices displayed in **USD (`$`)** (`1 USD = ৳120`, free delivery above `$125.00`)
- Clean Sign-In & Sign-Out controls across mobile & desktop headers, zero demo accounts, mandatory 2FA, and 3-step Google/Gmail flow
- **AI Virtual Try-On Studio** (Solo & Duo/Couple look with verified portraits & Before/After slider)
- **Tri-Party Live Shipments** (Buyer ↔ Seller ↔ Admin + Reach Down alerts + reverse return pickup + Bangladesh SVG route map)
- **Bilingual AI Stylist** grounded on live inventory (optional RAM-only Gemini API key)
- **Atlassian Jira Cloud Bridge** (`api/atlassian.ts` serverless proxy for Vercel)

## Quick Start

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Vercel Environment Variables (Atlassian Jira API)

In **Vercel Dashboard → Project Settings → Environment Variables**, add:

- `ATLASSIAN_DOMAIN` — e.g. `your-site.atlassian.net` (without `https://`)
- `ATLASSIAN_EMAIL` — your Atlassian account email
- `ATLASSIAN_API_TOKEN` — your rotated Atlassian API token (never hardcode in Git!)
- `JIRA_DEFAULT_PROJECT_KEY` — e.g. `STR`
