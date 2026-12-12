# Prototype Playground

A private gallery of small, self-contained prototypes. Separate from the portfolio site; it only shares the repo.

```bash
cd playground
npm install
npm run dev          # http://localhost:3000 (no password in dev)
npm run check        # lint + type-check + production build
npm run thumbnails   # light/dark thumbnails for every prototype
```

How to add a prototype, and every rule a prototype follows: [CLAUDE.md](./CLAUDE.md).

Deploy: a Vercel project with **Root Directory** `playground` and a `PLAYGROUND_PASSWORD` environment variable (Production and Preview).
