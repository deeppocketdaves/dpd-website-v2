# Deep Pocket Dave's website, v2

Static site built with [Astro](https://astro.build). The hero is a live 3D pool table (three.js).

```
npm install
npm run dev       # local preview
npm run build     # writes the finished site to dist/
```

## Where to change things

| What | File |
|---|---|
| Hours, phone, address, table count, price per game | `src/data/business.js` |
| Menu and prices | `src/data/menu.js` |
| House rules / FAQ | `src/data/faq.js` |
| Leagues and tournaments wording, Dave's story, winners' photos | `src/pages/index.astro` |
| Colors and type | top of `src/styles/site.css` |

The open/closed sign, footer and search-engine data all follow `business.js`.

## The hero table

- `src/scripts/pool-physics.js` is the simulation and the shot picking. It has no drawing code.
- `src/scripts/hero-table.js` draws it and handles the visitor's shots.
- `src/assets/hero-wide.webp` and `hero-tall.webp` are stills shown while it loads, and instead of it for
  visitors who prefer reduced motion or are saving data. If the table's look changes, open `/?still` and
  capture new ones.

Old page addresses (`/leagues/`, `/about/` and so on) redirect to the matching section; see `astro.config.mjs`.
